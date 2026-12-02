# AI-Assisted Development

- Human in the loop: all AI-written code is reviewed, tested and approved before merge. The owner approves anything that touches business identity, product information, legal compliance, customer data, payment processing, hosting spend, or production deployment
- Never put secrets, real customer data, or private business documents into prompts, memory files, or committed docs
- Do not claim work is done or tested without running it. Report actual command output summaries, not expectations
- Do not silently change business requirements. Raise it, write an ADR, get approval
- Do not delete or overwrite working code or files without establishing what they are for
- Do not run destructive git commands (force push, hard reset, clean). Do not suppress errors to make a build pass
- Check licences before adding a dependency (prefer MIT/Apache-2.0/BSD). Medusa Enterprise materials are off limits without a commercial agreement
- No paid service is created or subscribed to without explicit owner approval
