# Hosting

How the game is hosted on AWS. The reasons are in [docs/HOSTING.md](../docs/HOSTING.md). Only the owner deploys these stacks, with `deploy.sh`; GitHub can only release the game.

| Path | What it is |
| --- | --- |
| `foundation.yaml`, `game.yaml`, `edge.yaml` | The three stacks, in the order they are deployed |
| `settings.env` | Account, domain and other shared names. Nothing secret |
| `deploy.sh`, `lib/` | The owner's script. It runs in Git Bash on Windows too, and needs `aws`, `jq` and `openssl` |
| `server/` | Scripts, units and settings that run on the server |
| `rehearsal/` | Tries out both of the above with no AWS |

## First time
Sign in with `aws login --profile flynninc`. The hosted zone must exist, and the domain's name servers must point at it before `edge`. The privacy page gives `hello@togoodwealth.com`, so before `edge` that mailbox must exist, with its MX and TXT records in the zone, and have received a test message.

```sh
infra/deploy.sh foundation
infra/deploy.sh key
# In GitHub: run the Release workflow in upload-only mode, once Check has passed on that commit
infra/deploy.sh first-bundle <commit>
infra/deploy.sh game      # asks for the alert address
infra/deploy.sh edge
infra/deploy.sh protect
```

AWS emails the alert address to confirm it, once for each region. The site-down alarm fires until `edge` is up.

If `game` fails because the bundle is bad, delete the `tgw-game` stack in the console, choose another with `first-bundle`, and run `game` again.

## Sharing the account
Other projects can live in the same AWS account. Everything here is named `tgw-...` and labelled `Project=to-good-wealth`, and has its own network. Two things belong to the whole account:

- **The GitHub identity provider:** there can be only one. Another project should import `github-identity-provider` and make its own role.
- **The $20 budget alert:** it counts every project. Give each its own budget by label once there is a second one.

## Day to day
- **Release or roll back:** the Release button in GitHub. Neither kind ends a game. After a full release the old one stays until its games are over, for up to 6 hours, and only then is there room for the next full release. If one is refused because of that, wait, or tick force to end the oldest games.
- **A release is refused because of Check or the rehearsal:** a new bundle is built only for a commit on which the whole of Check has passed, and only if the last rehearsal of the server up to it has passed too. The message says what is missing and gives the commands. For the newest commit on `main` it is `gh workflow run check.yml --ref main`, and about 10 minutes, or the same with `rehearse.yml` and about 20. Rolling back to a bundle that is stored asks nothing. If a new vulnerability notice is in the way of something urgent, see section 7 of [the hosting plan](../docs/HOSTING.md).
- **Changed a template:** `deploy.sh game` or `deploy.sh edge`. It lists the changes, and asks first if the server would be replaced or restarted.
- **Changed the game's settings** (`GameSettings` in `game.yaml`): `deploy.sh game`, then a full release.
- **Changed `server/`, or the server is broken, or its zone is down:** `deploy.sh game --replace-server`. All games end, and the site is down for several minutes.
- **Send alarms elsewhere:** `deploy.sh game --alert-email ADDRESS`, then `deploy.sh edge`. Confirm both emails from AWS.
- **Each quarter:** `deploy.sh game --new-image`.
- **Change the origin key:** `deploy.sh rotate-key begin`, a full release, `deploy.sh edge` once the older release has closed, `deploy.sh rotate-key finish`, then another full release. Until that last one the server still accepts the old key.
- **`deploy.sh` was interrupted:** once the stack has settled, `deploy.sh resume`. It lifts the block on releases, which otherwise lapses within 90 minutes. If a replacement with `--bundle` was cut off, it also makes the bucket name the right bundle again, whichever server won.

## Moving to side-by-side releases, once
The server that is live now knows nothing of slots or the front desk, and it reads its scripts only when it is made. So the first time needs a new server. After that, the Release button does everything. Do it at a quiet moment: **all games end, and the site is down for several minutes.**

1. Merge to `main`, and wait until Check and Rehearse the server are green.
2. Run the Release workflow in **upload-only** mode, and note the commit. A full release cannot do this step: the present server refuses a bundle with a front desk in it, and the new one refuses a bundle without.
3. `infra/deploy.sh game --replace-server --bundle <commit>`. It asks before it stops anything. The new server takes the public address only once it is healthy. If it never is, the old one comes back with the old bundle.
4. Open a room on the site. Then do a full release of a small change, and see that the room plays on.

From the merge until step 3, only commits from before it can be released. `game --replace-server` without `--bundle` is refused until then, as the new scripts cannot install the old bundle. After step 3, commits from before the front desk can no longer be released.

## On the server
Get a shell with `aws ssm start-session --target <instance> --profile flynninc --region eu-west-2`. This needs the Session Manager plugin.

| Path | What it is |
| --- | --- |
| `/opt/tgw` | `infra/server`, as uploaded |
| `/srv/tgw/a`, `/srv/tgw/b` | The release in each slot. No link means that the slot is free |
| `/srv/tgw/current` | Which slot gets new visitors |
| `/srv/tgw/front` | The front desk program |
| `/var/lib/tgw/retired-a` or `-b` | When the older release must close, whether its players were warned, and which process was told |
| `/var/lib/tgw/pointer` | The commit that the bucket was last told is live. If it differs from the live one, the bucket is told again within the minute |
| `/etc/tgw/game.env` | Settings and the origin key, readable by root only |
| `/var/log/tgw/game-a.log`, `game-b.log`, `front.log`, `ops.log` | Each slot, the front desk, and everything else. All go to the `/tgw/game` log group |

`systemctl status 'tgw-game@*' tgw-front` shows what is running, and `systemctl list-timers 'tgw-*'` the watchdog, heartbeat, nightly update and the check that closes the older release. `curl 127.0.0.1:9081/activity` says how many rooms slot a has open, and 9082 slot b.

## Rehearsing
```sh
infra/rehearsal/rehearse-deploy.sh  # deploy.sh, a few seconds, or some minutes on Windows
infra/rehearsal/rehearse.sh         # the server, about 20 minutes, needs Docker
```

GitHub runs the first on every change, and the second (`rehearse.yml`) when `server/`, `rehearsal/`, `game.yaml` or the front desk changes. That one runs the real scripts and the user data and release commands from the template, on Amazon Linux 2023, with stand-ins for `aws`, `dnf` and `cfn-signal`.
