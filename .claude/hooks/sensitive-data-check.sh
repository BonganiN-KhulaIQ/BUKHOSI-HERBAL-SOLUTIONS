#!/usr/bin/env bash
# This project was developed with assistance from AI tools.
#
# sensitive-data-check.sh — Scan for potential sensitive data patterns
#
# This script checks text input for patterns that may indicate sensitive data
# (credentials, internal hostnames, PII) that should not be sent to AI tools.
#
# USAGE:
#   As a standalone check:
#     echo "some text" | .claude/hooks/sensitive-data-check.sh
#
#   As a Claude Code pre-tool hook (in .claude/settings.json):
#     {
#       "hooks": {
#         "PreToolUse": [
#           {
#             "matcher": ".*",
#             "command": ".claude/hooks/sensitive-data-check.sh"
#           }
#         ]
#       }
#     }
#
# BEHAVIOR:
#   - Reads from stdin
#   - Checks for common sensitive data patterns
#   - Exits 0 (success) if no patterns found
#   - Exits 1 with a warning message if patterns are detected
#
# CUSTOMIZATION:
#   - Add project-specific patterns to the CUSTOM_PATTERNS array below
#   - Adjust the internal hostname patterns for your organization

set -uo pipefail

# Read input from stdin
INPUT=$(cat)

WARNINGS=()
HARD=0  # set to 1 for findings that must block the tool call (exit 2)

# Helper: grep wrapper that won't exit on no-match (grep returns 1 on no match)
check_pattern() {
    echo "$INPUT" | grep "$@" >/dev/null 2>&1
}

# --- AWS Keys ---
if check_pattern -qE -- 'AKIA[0-9A-Z]{16}'; then
    WARNINGS+=("Possible AWS Access Key ID detected (AKIA...)")
fi

# --- AWS Secret Keys ---
if check_pattern -qE -- '[A-Za-z0-9/+=]{40}' && check_pattern -qiE -- '(aws|secret|key)'; then
    WARNINGS+=("Possible AWS Secret Access Key detected")
fi

# --- Generic API keys/tokens ---
if check_pattern -qiE -- '(api[_-]?key|api[_-]?token|access[_-]?token|auth[_-]?token|secret[_-]?key)[[:space:]]*[=:][[:space:]]*['"'"'"][A-Za-z0-9_\-]{20,}'; then
    WARNINGS+=("Possible API key or token assignment detected")
fi

# --- Private keys ---
if check_pattern -qE -- 'BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY'; then
    WARNINGS+=("Private key block detected")
fi

# --- Internal IP ranges (common RFC 1918) ---
if check_pattern -qE -- '(10\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}|172\.(1[6-9]|2[0-9]|3[01])\.[0-9]{1,3}\.[0-9]{1,3}|192\.168\.[0-9]{1,3}\.[0-9]{1,3})'; then
    WARNINGS+=("Internal IP address detected — consider using a placeholder")
fi

# --- Password patterns ---
if check_pattern -qiE -- '(password|passwd|pwd)[[:space:]]*[=:][[:space:]]*['"'"'"][^'"'"'"]{4,}'; then
    WARNINGS+=("Possible password assignment detected")
fi

# --- Connection strings ---
if check_pattern -qiE -- '(mongodb|postgres|mysql|redis|amqp|jdbc)://[^[:space:]]+@'; then
    WARNINGS+=("Database/service connection string with credentials detected")
fi

# --- GitHub/GitLab tokens ---
if check_pattern -qE -- '(ghp_[A-Za-z0-9]{36}|glpat-[A-Za-z0-9\-]{20,})'; then
    WARNINGS+=("GitHub/GitLab personal access token detected")
fi

# --- BUKHOSI-specific patterns ---
if check_pattern -qE -- 'BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY|ghp_[A-Za-z0-9]{36}|AKIA[0-9A-Z]{16}'; then
    HARD=1
fi
if check_pattern -qiE -- '(merchant[_-]?key|passphrase|payfast[_a-z]*secret|jwt[_-]?secret|cookie[_-]?secret)[[:space:]]*[=:][[:space:]]*['"'"'"]?[A-Za-z0-9_\-]{12,}'; then
    WARNINGS+=("Possible payment or application secret assignment (merchant key, passphrase, JWT/cookie secret)")
    HARD=1
fi
# South African ID number shape (13 digits) - potential customer personal information
if check_pattern -qE -- '(^|[^0-9])[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])[0-9]{4}[01][0-9]{2}([^0-9]|$)'; then
    WARNINGS+=("Possible South African ID number - customer personal information must not be used in prompts, tests or commits")
    HARD=1
fi

# --- Custom patterns (add your own below) ---
# CUSTOM_PATTERNS=(
#     'pattern1:Description of what was found'
#     'pattern2:Description of what was found'
# )
# for entry in "${CUSTOM_PATTERNS[@]}"; do
#     pattern="${entry%%:*}"
#     description="${entry#*:}"
#     if echo "$INPUT" | grep -qE "$pattern"; then
#         WARNINGS+=("$description")
#     fi
# done

# --- Report results ---
if [ ${#WARNINGS[@]} -gt 0 ]; then
    echo "WARNING: Potential sensitive data detected in input:"
    echo ""
    for warning in "${WARNINGS[@]}"; do
        echo "  - $warning"
    done
    echo ""
    echo "Project rules (.claude/rules/ai-development.md, popia-privacy.md) prohibit secrets,"
    echo "real customer data, and private credentials in prompts, files, and commits."
    echo "Use placeholders or synthetic data."
    if [ "$HARD" -eq 1 ]; then
        exit 2
    fi
    exit 1
fi

exit 0
