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
# In GitHub: run the Release workflow in upload-only mode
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
- **Release or roll back:** the Release button in GitHub. A page-only release leaves games running.
- **Changed a template:** `deploy.sh game` or `deploy.sh edge`. It lists the changes, and asks first if the server would be replaced or restarted.
- **Changed the game's settings** (`GameSettings` in `game.yaml`): `deploy.sh game`, then a full release.
- **Changed `server/`, or the server is broken, or its zone is down:** `deploy.sh game --replace-server`. The site is down for several minutes.
- **Send alarms elsewhere:** `deploy.sh game --alert-email ADDRESS`, then `deploy.sh edge`. Confirm both emails from AWS.
- **Each quarter:** `deploy.sh game --new-image`.
- **Change the origin key:** `deploy.sh rotate-key begin`, a full release, `deploy.sh edge`, `deploy.sh rotate-key finish`, then another full release. Until that last one the server still accepts the old key.
- **`deploy.sh` was interrupted:** once the stack has settled, `deploy.sh resume`. Otherwise the block on releases lapses within 90 minutes.

## On the server
Get a shell with `aws ssm start-session --target <instance> --profile flynninc --region eu-west-2`. This needs the Session Manager plugin.

| Path | What it is |
| --- | --- |
| `/opt/tgw` | `infra/server`, as uploaded |
| `/srv/tgw/live` | The running release |
| `/etc/tgw/game.env` | Settings and the origin key, readable by root only |
| `/var/log/tgw/game.log`, `ops.log` | The game, and everything else. Both go to the `/tgw/game` log group |

`systemctl status tgw-game` shows the game, and `systemctl list-timers 'tgw-*'` the watchdog, heartbeat and nightly update.

## Rehearsing
```sh
infra/rehearsal/rehearse-deploy.sh  # deploy.sh, a few seconds
infra/rehearsal/rehearse.sh         # the server, about 10 minutes, needs Docker
```

GitHub runs the first on every change. Run the second yourself after any change to `server/` or `game.yaml`. It runs the real scripts and the user data and release commands from the template, on Amazon Linux 2023, with stand-ins for `aws`, `dnf` and `cfn-signal`.
