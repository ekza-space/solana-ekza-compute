//! An isolated allowance for two test operators. Only the six-decimal demo mint is accepted.
use anchor_lang::prelude::*;
use anchor_spl::token::{self, CloseAccount, Mint, Token, TokenAccount, TransferChecked};

declare_id!("2WS5iR7FLBkU2Z1qJeCP561tijdhbeTYGtwtrLyN4Jjv");
const TEST_MINT: Pubkey = pubkey!("mRpoNWtV6w3Wpp6v6SLH4SvWuwsHeW9nsZ2D6NPZ1Vf");
const PRICE: u64 = 1_000;
const NET: u64 = 900;
const MAX_BUDGET: u64 = 5_000_000;
const SEED: &[u8] = b"kitten-v1";

#[program]
pub mod ekza_compute {
    use super::*;

    pub fn open(ctx: Context<Open>, period: [u8; 16], units: u64, lifetime: u32) -> Result<()> {
        require!(
            (PRICE..=MAX_BUDGET).contains(&units) && units % PRICE == 0,
            Fault::Budget
        );
        require!((30..=3600).contains(&lifetime), Fault::Lifetime);
        let a = ctx.accounts;
        let destinations = [a.first.key(), a.second.key(), a.treasury.key()];
        for (index, addr) in destinations.iter().enumerate() {
            require!(
                !destinations[..index].contains(addr)
                    && *addr != a.vault.key()
                    && *addr != a.source.key(),
                Fault::Destination
            );
        }
        // A pre-created vault must have no outside transfer or close permission.
        require!(
            a.vault.delegate.is_none() && a.vault.close_authority.is_none(),
            Fault::Vault
        );
        require!(
            a.mint.decimals == 6
                && a.mint.mint_authority.is_none()
                && a.mint.freeze_authority.is_none(),
            Fault::Mint
        );
        a.budget.set_inner(Budget {
            owner: a.owner.key(),
            crank: a.crank.key(),
            period,
            vault: a.vault.key(),
            destinations,
            funded: units,
            paid: [0; 2],
            closed: false,
            expires: Clock::get()?.unix_timestamp + i64::from(lifetime),
            bump: ctx.bumps.budget,
        });
        pay(
            &a.token_program,
            &a.mint,
            &a.source,
            &a.vault,
            a.owner.to_account_info(),
            &[],
            units,
        )
    }

    // Only the two cumulative counters cross the wire. The delegate has no choice
    // of token, recipients, tariff, maximum total, or extension of the period.
    pub fn settle(ctx: Context<Settle>, counts: [u32; 2]) -> Result<()> {
        let a = ctx.accounts;
        let b = &a.budget;
        require!(
            !b.closed && Clock::get()?.unix_timestamp < b.expires,
            Fault::Expired
        );
        let delta0 = u64::from(counts[0].checked_sub(b.paid[0]).ok_or(Fault::Stale)?);
        let delta1 = u64::from(counts[1].checked_sub(b.paid[1]).ok_or(Fault::Stale)?);
        require!(
            (u64::from(counts[0]) + u64::from(counts[1])) * PRICE <= b.funded,
            Fault::Budget
        );
        let seeds: &[&[u8]] = &[SEED, b.owner.as_ref(), &b.period, &[b.bump]];
        for (to, amount) in [
            (&a.first, delta0 * NET),
            (&a.second, delta1 * NET),
            (&a.treasury, (delta0 + delta1) * (PRICE - NET)),
        ] {
            if amount > 0 {
                pay(
                    &a.token_program,
                    &a.mint,
                    &a.vault,
                    to,
                    b.to_account_info(),
                    &[seeds],
                    amount,
                )?;
            }
        }
        a.budget.paid = counts;
        Ok(())
    }

    // Always available after the cutoff, even if the delegate is gone.
    // Close the token vault, retain the small period record to prevent reopening.
    pub fn refund(ctx: Context<Refund>) -> Result<()> {
        let a = ctx.accounts;
        let b = &a.budget;
        require!(
            !b.closed && Clock::get()?.unix_timestamp >= b.expires,
            Fault::TooEarly
        );
        let seeds: &[&[u8]] = &[SEED, b.owner.as_ref(), &b.period, &[b.bump]];
        if a.vault.amount > 0 {
            pay(
                &a.token_program,
                &a.mint,
                &a.vault,
                &a.destination,
                b.to_account_info(),
                &[seeds],
                a.vault.amount,
            )?;
        }
        token::close_account(CpiContext::new_with_signer(
            a.token_program.to_account_info(),
            CloseAccount {
                account: a.vault.to_account_info(),
                destination: a.owner.to_account_info(),
                authority: b.to_account_info(),
            },
            &[seeds],
        ))?;
        a.budget.closed = true;
        Ok(())
    }
}

fn pay<'info>(
    program: &Program<'info, Token>,
    mint: &Account<'info, Mint>,
    from: &Account<'info, TokenAccount>,
    to: &Account<'info, TokenAccount>,
    authority: AccountInfo<'info>,
    seeds: &[&[&[u8]]],
    amount: u64,
) -> Result<()> {
    token::transfer_checked(
        CpiContext::new_with_signer(
            program.to_account_info(),
            TransferChecked {
                from: from.to_account_info(),
                mint: mint.to_account_info(),
                to: to.to_account_info(),
                authority,
            },
            seeds,
        ),
        amount,
        6,
    )
}

#[account]
#[derive(InitSpace)]
pub struct Budget {
    pub owner: Pubkey,
    pub crank: Pubkey,
    pub period: [u8; 16],
    pub vault: Pubkey,
    pub destinations: [Pubkey; 3],
    pub funded: u64,
    pub paid: [u32; 2],
    pub expires: i64,
    pub bump: u8,
    pub closed: bool,
}

#[derive(Accounts)]
#[instruction(period: [u8;16])]
pub struct Open<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    pub crank: Signer<'info>,
    #[account(init, payer=owner, space=8+Budget::INIT_SPACE,
              seeds=[SEED, owner.key().as_ref(), &period], bump)]
    pub budget: Account<'info, Budget>,
    #[account(address=TEST_MINT)]
    pub mint: Account<'info, Mint>,
    #[account(mut, constraint=source.owner==owner.key(), constraint=source.mint==TEST_MINT)]
    pub source: Account<'info, TokenAccount>,
    #[account(mut, constraint=vault.owner==budget.key(), constraint=vault.mint==TEST_MINT)]
    pub vault: Account<'info, TokenAccount>,
    #[account(constraint=first.mint==TEST_MINT)]
    pub first: Account<'info, TokenAccount>,
    #[account(constraint=second.mint==TEST_MINT)]
    pub second: Account<'info, TokenAccount>,
    #[account(constraint=treasury.mint==TEST_MINT)]
    pub treasury: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Settle<'info> {
    pub crank: Signer<'info>,
    #[account(mut, has_one=crank, has_one=vault)]
    pub budget: Account<'info, Budget>,
    #[account(address=TEST_MINT)]
    pub mint: Account<'info, Mint>,
    #[account(mut)]
    pub vault: Account<'info, TokenAccount>,
    #[account(mut,address=budget.destinations[0] @ Fault::Destination)]
    pub first: Account<'info, TokenAccount>,
    #[account(mut,address=budget.destinations[1] @ Fault::Destination)]
    pub second: Account<'info, TokenAccount>,
    #[account(mut,address=budget.destinations[2] @ Fault::Destination)]
    pub treasury: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct Refund<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(mut,has_one=owner,has_one=vault)]
    pub budget: Account<'info, Budget>,
    #[account(address=TEST_MINT)]
    pub mint: Account<'info, Mint>,
    #[account(mut)]
    pub vault: Account<'info, TokenAccount>,
    #[account(mut,constraint=destination.owner==owner.key(),constraint=destination.mint==TEST_MINT)]
    pub destination: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[error_code]
pub enum Fault {
    Budget,
    Lifetime,
    Destination,
    Vault,
    Mint,
    Stale,
    Expired,
    TooEarly,
}
