#!/bin/sh
# Runs on `pnpm install`. Git makes up a commit address from the machine's and the account's names when a checkout has
# none, and this repository is public. A checkout with no address, or with a placeholder one (.invalid), commits as
# Papercut Labs. An address of your own stays.
[ -e .git ] || exit 0
case "$(git config user.email 2>/dev/null)" in
  "" | *.invalid)
    git config user.name "Papercut Labs" && git config user.email "office@papercut-labs.com" && echo "This checkout commits as Papercut Labs <office@papercut-labs.com>."
    ;;
esac
exit 0
