# Hosting plan: To Good Wealth on AWS with CloudFormation

The game has been live at togoodwealth.com since December 2026. How to use it is in [infra/README.md](../infra/README.md); this page says why it is so. Checked against AWS documentation on 24 December 2026. Prices are US dollars before VAT, for London, with no free credits counted. **Unconfirmed** marks what the documentation does not settle.

## 1. Recommendation
Run one small server in London, with CloudFront in front of it on the Free flat-rate plan. The Go server keeps serving both the page and the games. Three CloudFormation stacks describe all of it.

| | Idle | Modest play |
| --- | --- | --- |
| Server, `t4g.micro` (2 vCPU, 1 GB) | $6.86 | $6.86 |
| Public IPv4 address | $3.65 | $3.65 |
| 8 GB disk | $0.74 | $0.74 |
| CloudFront, firewall, certificate, DNS zone (Free plan) | $0 | $0 |
| Logs, alarms, releases bucket | under $0.10 | under $0.50 |
| Domain, $16 a year | $1.33 | $1.33 |
| **Total a month** | **about $13** | **about $13** |

With 20% VAT that is about $15. "Modest" means 1,000 new visitors and 200 four-player games of 45 minutes: about 18 GB of the plan's 100 GB, at 15 MB a visitor (an estimate) plus 4 MB per player-hour, as measured in December 2026. Both are higher since: the state of a game has grown, and each flight to a real place adds a few MB. Measure them again in the first weeks, and watch the traffic and processor alarms.

Why this one:
- **The bill is nearly fixed.** The Free plan [never charges for extra traffic](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html), and traffic from the server to CloudFront is free.
- **Only small code changes.** The server already sends the right headers, caching rules and page fallback. Section 10 lists them.
- **Little to look after:** no database, load balancer or container registry, and one secret.

The price of that simplicity: one machine in one zone. If it fails, the site is down and the games in progress are lost. A load balancer would not save them either, because games live in one process's memory.

```mermaid
flowchart LR
  P[Players] -->|HTTPS and wss| CF[CloudFront Free plan<br/>firewall, certificate, cache]
  CF -->|HTTP 8080 plus secret header<br/>CloudFront addresses only| S[One server, London<br/>front desk, and one or two releases<br/>of the Go server: page, /ws, /healthz]
  GH[GitHub Actions] -->|bundle| B[(Releases bucket)]
  GH -->|run release document| S
  B --> S
  S -->|logs and heartbeat| CW[CloudWatch] -->|email| O[Owner]
```

## 2. Designs compared
| Design | Per month, idle | Upkeep | When something fails |
| --- | --- | --- | --- |
| **A. One server + CloudFront Free (chosen)** | $13 | OS updates, automated below | Crash: back in seconds. Lost machine: AWS recovers it, or replace it from the template |
| B. Fargate container + load balancer + CloudFront Free | $48 | No OS. Image rebuilds, and AWS retires tasks on its own dates | Best: replaces itself |
| C. Private server + CloudFront VPC origin, pay as you go | About $50 with a NAT gateway | Same as A, more networking | Same as A, but replacing the server is awkward |
| D. Lightsail container service | $8 to $16 | Least | Restart behaviour undocumented |
| E. One server with no CDN | $13 | A, plus certificates on the server | Same as A |

- **B** is the best alternative. It costs nearly four times as much, and a restart still ends the games there. Choose it if you never want to own an operating system.
- **C** hides the server fully, but [VPC origins are not in the Free or Pro plans](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html), so the fixed bill goes.
- **D** has no documented way to stop the old copy before the new one starts, which can split a room's players across two servers. WebSocket support is **unconfirmed**.
- **E** has the riskiest bill: 43 MB of music at $0.09 a GB beyond 100 GB, with no cap.
- **Ruled out:** App Runner is closed to new customers, and ECS Express Mode always runs two versions during a release.

**The ceiling.** Every design stops at one process. A desktop load test of 500 full rooms used 269 MB of memory. I estimate `t4g.micro` sustains about 200 full rooms. While two releases run, each may hold `MAX_ROOMS`, so start with 100 and raise it once step 11 has measured the real machine (section 7 has the memory sums). `t4g.small` (about $7 more) should reach 500. A room's code already says which of two slots it is in, which is the start of routing by room, should one process ever not be enough.

## 3. Stacks
Files live in `infra/`. Deploy them in this order. Only the owner deploys stacks; GitHub cannot.

| File and region | Resources | Exports and needs | If deleted |
| --- | --- | --- | --- |
| `foundation.yaml`, eu-west-2 | `AWS::S3::Bucket` and `BucketPolicy` (releases), `AWS::IAM::OIDCProvider` (GitHub), `AWS::IAM::Role` (release) | Exports the bucket name. Needs the GitHub identity and the owner's sign-in | Releases stop; the game keeps running. The bucket is retained |
| `game.yaml`, eu-west-2 | Network: `AWS::EC2::VPC`, two `Subnet` in different zones, `InternetGateway`, `VPCGatewayAttachment`, `RouteTable`, `Route`, two `SubnetRouteTableAssociation`, `SecurityGroup`.<br>Server: `AWS::EC2::Instance`, `EIP`, `EIPAssociation`, `AWS::IAM::Role`, `InstanceProfile`, `AWS::Route53::RecordSet` (`origin.<domain>`, one-hour lifetime).<br>Operations: `AWS::SSM::Parameter` (game settings), `AWS::SSM::Document` (release), `AWS::Logs::LogGroup`, three `MetricFilter`, four `AWS::CloudWatch::Alarm`, `AWS::SNS::Topic` with email | Imports the bucket name. Needs the hosted zone, the origin key and a current bundle | Site down and games lost. Recreating it installs the current bundle again |
| `edge.yaml`, us-east-1 (the only region for CloudFront certificates and firewalls) | `AWS::CertificateManager::Certificate`, `AWS::WAFv2::WebACL`, two `AWS::WAFv2::IPSet` (block lists), `AWS::CloudFront::Distribution`, `AWS::CloudFront::Function`, `AWS::PricingPlanManager::Subscription`, four `AWS::Route53::RecordSet` (A and AAAA for the domain and `www`), three alarms, `AWS::SNS::Topic` with email | Outputs the distribution ID. Needs the hosted zone and `origin.<domain>` | Site unreachable; games end. The server is untouched |

- **The subscription must name three things:** the distribution, the firewall and `arn:aws:route53:::hostedzone/<HostedZoneId>`. A zone that is not attached [stays on normal pricing](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html).
- **The plan is a gate.** The four public DNS records depend on the subscription. If AWS refuses the Free plan, the stack rolls back before the domain goes live.
- **The release document has a fixed name,** because the GitHub role refers to it before it exists. It needs `UpdateMethod: NewVersion`; the [default is to replace it](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-ssm-document.html), which clashes with a fixed name. Old versions stay runnable, and permissions cannot exclude them, so `deploy.sh` deletes superseded versions after each update.
- **Outside CloudFormation:** the $20 budget alert, made by hand; the domain (registered at GoDaddy), its hosted zone in Route 53, and the origin key. CloudFormation cannot create encrypted parameters, so `deploy.sh` generates that key once.
- **Protection:** termination protection on all three stacks, `Retain` on the bucket. Every update goes through a change set, and `deploy.sh` stops for confirmation if the server would be replaced or restarted.

### Replacing the server
One lever does it: the `ActiveSubnet` parameter, `A` or `B`. Changing an instance's subnet [always replaces it](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-ec2-instance.html). Flip it for a broken server, a lost zone or a changed boot script. A new `ImageId` also replaces the server, and is the way out if the other zone is the broken one.

- **Why two subnets from the start:** moving one subnet to another zone also needs a [new address range](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-ec2-subnet.html), so the update would fail during an outage. A spare subnet is free.
- **Boot script edits alone do nothing.** CloudFormation only restarts the machine, and the script [runs only at first launch](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/user-data.html). `deploy.sh` refuses such an edit unless the subnet or image changes too.
- **Order:** `deploy.sh` stops both releases and their watchdog on the old server first, so players get close code 1012 rather than a frozen screen. The new server is created only after the default route and both route table associations, and both subnets set `MapPublicIpOnLaunch: true`: without [an address of its own](https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Internet_Gateway.html) it could download nothing until the public address moved, and would never report healthy. It updates itself, installs the current bundle and reports healthy. Only then does the public address move.
- **The site is down for those minutes.** If the new server never reports healthy, the update rolls back and `deploy.sh` restarts the game on the old one.

## 4. Parameters
| Parameter | Stack | Value |
| --- | --- | --- |
| `DomainName`, `HostedZoneId` | game, edge | `togoodwealth.com`, and the ID of the hosted zone |
| `AlertEmail` | game, edge | `deploy.sh` asks for it once, and `game --alert-email` changes it; it is never in the repo |
| `OwnerArn` | foundation | The owner's daily AWS sign-in, the only one that runs `deploy.sh` |
| `GitHubSubject` | foundation | Exact repository and `main` branch, with their numeric IDs, read from the live setting. Kept in `settings.env` |
| `InstanceType` | game | `t4g.micro` |
| `ImageId` | game | A pinned Amazon Linux 2023 arm64 image. `deploy.sh` looks it up for the first server, then keeps it until `--new-image` each quarter. Never "latest" on every deploy: an unrelated update could then replace the server |
| `ActiveSubnet` | game | `A`; see section 3 |
| `CloudFrontPrefixListId`, `ServerFilesHash` | game | The first looked up once for eu-west-2; the second set by `deploy.sh` |
| `OriginKey` | edge | Hidden (`NoEcho`). `deploy.sh` fills it in from the encrypted parameter in eu-west-2 |

Game settings (`PORT=8080`, `TRUST_PROXY=1`, `MAX_ROOMS=100`) live in one SSM parameter in `game.yaml`. The server reads them, and the origin key, at first boot and at each full release. `ALLOWED_ORIGINS` stays empty. `PORT` is the front desk's; what differs between the two slots is in `infra/server/config`.

## 5. Routing, caching and headers
One distribution, one origin (`origin.<domain>`, HTTP, port 8080), two behaviours:

| Path | Cache policy | Forwarding policy | Notes |
| --- | --- | --- | --- |
| `/ws` | `CachingDisabled` | `AllViewer` | HTTPS only, no compression, no edge function. Passes the real `Host` and `Origin`, so the origin check works |
| Everything else | `UseOriginCacheControlHeaders-QueryStrings` | none | GET and HEAD, redirect to HTTPS, compression on, edge function below |

- **Only AWS-managed policies.** The Free plan excludes custom ones.
- **Why the query-string version:** audio addresses end in `?v=<hash>`. The [plain version ignores that](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/using-managed-cache-policies.html) and could store an old sound under a new address.
- **Edge function,** run before the cache lookup. It redirects `www` to the bare domain and keeps the query, so invite links work. It also removes cookies, `Origin`, the method-override headers, and every query value except `v` under `/audio/`. The managed policy puts all of those in the cache key, so junk values would otherwise force each request through to the server. Random `v` values still can; the firewall limits that. It refuses WebSocket requests on any path but `/ws`, because a disguised `/%77s` would lose its `Origin` and so pass the server's origin check.
- **Caching follows the server's headers:** `assets/` for a year, `index.html` checked every time, everything else for an hour. After a release `audio/manifest.json` can be stale for an hour or two, so an open or returning page may use the old sound list. That is acceptable and needs no cache clearing.
- **Security headers and the page fallback** come from the Go server unchanged. **Error caching** is 0 seconds for 403, 500, 502, 503 and 504, so a brief fault is not remembered.
- **Idle limit:** CloudFront closes a socket after [10 minutes without data from the server](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/cloudfront-limits.html). The 25-second ping prevents that. AWS documents no maximum lifetime; step 9 tests 90 minutes.

## 6. Network and permissions
- **Between the programs:** the front desk listens on 8080 and the two game servers on 8081 and 8082. Only the front desk speaks to those, so they listen on the machine itself (`LISTEN_HOST` in `infra/server/config`), and the security group keeps the ports closed as well. That is so from the first bundle that knows `LISTEN_HOST`, on a server made with that setting. An older bundle still starts there, so rolling back works, but it listens on every address, and only the security group and the origin key protect it. Each also has a control address, 9081 or 9082, for the release scripts and the other slot. That one asks for no key, so the server refuses to open it anywhere but on the machine itself.
- **Inbound:** port 8080 only, from AWS's list of CloudFront addresses. No SSH; the owner gets a shell through Session Manager. **Outbound:** port 443 only.
- **Secret origin header.** That address list covers every CloudFront customer. Someone could point their own distribution at our server and [rewrite `X-Forwarded-For`](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/RequestAndResponseBehaviorCustomOrigin.html), which would defeat the per-visitor limits. So our distribution [adds `X-Origin-Key`](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/add-origin-custom-headers.html), and the server answers 403 without it. The only exception is `/healthz` asked from the machine itself. The key never enters the repo, a bundle, a command line, or a stack's outputs or metadata; `deploy.sh` passes it through a private temporary file. To rotate it: add the new key beside the old, do a full release, wait for the older release to close, as it does not know the new key, update `edge`, remove the old key, then do another full release. Until that last one the server still accepts the old key.
- **Server role:** an inline policy, not AWS's standard one, which can [read every parameter in the account](https://docs.aws.amazon.com/aws-managed-policy/latest/reference/AmazonSSMManagedInstanceCore.html). It allows Session Manager and release commands, the game's own parameters, reading bundles, writing the "current" pointer, and its own log group.
- **Game servers and front desk:** unprivileged, read-only view of the system, and blocked from the metadata address (`IPAddressDeny=169.254.0.0/16`), so a bug in one cannot fetch the role's credentials. They cannot open the lock files that releases and system updates use, because on Linux reading a file is enough to lock it. IMDSv2 is required with a hop limit of 1. The disk is encrypted.
- **GitHub release role:** short-lived sign-in, only from `main`, with the `sts.amazonaws.com` audience. It may add and list bundles, find the server, run the one release document on the one tagged server and read the result. It cannot overwrite or delete bundles, move the pointer, change stacks or run other commands.
- **Release document:** the commit must match `^[0-9a-f]{40}$`, mode and force have fixed choices, and values arrive as [environment variables](https://docs.aws.amazon.com/systems-manager/latest/userguide/documents-syntax-data-elements-parameters.html), never pasted into a command. That needs SSM Agent 3.3.2746.0 or later, so first boot checks the version before reporting healthy, and the document stops if a value is empty. GitHub sends it to one instance ID, and `deploy.sh` blocks releases while it runs. That block lapses after 90 minutes, so an interrupted run cannot leave the game stopped.
- **Releases bucket:** no public access, HTTPS only, versioned, and [write-once](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes-enforce.html) for bundles. The bucket policy itself says who may write: only the GitHub role for bundles, the server role and the owner for `current`, and the owner for server scripts. Only the owner may delete anything. It does so by denying `Principal: "*"` unless `aws:PrincipalArn` matches, because S3 [rejects a policy whose principal does not exist yet](https://repost.aws/knowledge-center/s3-invalid-principal-in-policy-error). The roles have fixed names, and the owner's sign-in is a parameter.

**Accepted compromise:** CloudFront to the server is plain HTTP. It carries nicknames, seat tokens and the origin key, but no passwords or payments. Revisit this if accounts or payments ever arrive.

## 7. Releases
All tests run on each pull request and each push to `main`. A release is a button in GitHub Actions, never automatic. Rollback is the same button with an older commit. It has four separate jobs:
1. **Look:** checks that the commit is on `main`, and whether its bundle is already stored. If so the build and upload are skipped, so a retry or a rollback uses the stored one.
2. **Ask whether Check and the rehearsal passed:** unless the bundle is stored, the newest full run of `check.yml` on exactly that commit must have passed, and so must the last rehearsal of the server (`rehearse.yml`) up to it. It has no AWS sign-in, and may only read the repo and its runs.
3. **Build:** read-only access to the repo and no AWS sign-in. It runs `npm ci --ignore-scripts` where the build allows, and makes one bundle: the arm64 server and front desk, and the page, about 50 MB.
4. **Deploy:** signs in to AWS, uploads the bundle as one object with its SHA-256 checksum attached (a single `s3api put-object` with `--checksum-sha256` and `--if-none-match '*'`, because `aws s3 cp` splits large files and stores a different checksum), and runs the release document. It installs nothing.

**What counts as passed** is decided by `.github/scripts/checked.mjs`, which has tests of its own:
- Only a run from a push or started by hand counts. The weekly run looks only for vulnerabilities, and a pull request's run tests what a merge would give.
- The newest one decides, by when it last started. So a failure after a pass refuses the commit, one that is still going has to be waited for, and a run that is started again counts from then.
- **The rehearsal** takes about 20 minutes, so it runs only when the server's scripts, the front desk or the game server has changed. For any other commit the last one before it on `main` decides, so a failure holds up every later commit until it is cured or a new rehearsal passes. It is played on the last commit of a push. Release that one, and not one from the middle.
- **A commit with no run:** a push that changes only documents or designs starts none, and a push of several commits tests only the last. The refusal gives the commands that start one. GitHub runs a workflow on a branch and not on a commit, so an older commit gets a branch of its own until its run has passed.
- **A rollback asks nothing**, as long as the bundle is stored. It was stored only after its commit had passed here, or before this was asked (31 December 2026), and nobody but the owner can delete or replace it. Asking again could refuse the one good release on a bad day, when tests fail for a reason of their own or GitHub has deleted an old run. A rollback to a commit that was never stored is a new build, and has to pass like any other. There is no box to tick that skips the question.
- **A release that failed halfway:** start a new one from the Release button. "Re-run failed jobs" in GitHub does not ask again, so it would miss a test that has failed since.

**When Check fails for a reason outside the code.** `govulncheck` asks a live list, so a commit that passed yesterday can fail today. Take the first of these that works:
1. Update Go or the package, if a cure is out.
2. Go back to a stored bundle, if that is good enough for now.
3. If a cure is out for neither and something worse has to be put right today, make an exception for that one notice, by its number, in the `vulnerabilities` job of `check.yml`. Every other notice must still fail; `govulncheck` has no setting for this, so read its `-format json` result. Write beside it why the game is safe enough meanwhile and the day it ends, have it reviewed, and put it on `main` with the urgent change. Check then has to pass as always. Take it out as soon as a cure is out.

So a bad dependency cannot reach AWS from the build. It could still slip code into the bundle, but that code runs only as the unprivileged game user: the install script and service files come from the owner's stack, and nothing in a bundle runs as root. All actions are pinned to a full commit. **Write access to `main` still means control of the game.**

**The current bundle.** A small `current` object in the bucket holds the live commit. The server moves it only after a release, rollback or page-only release passes its health check, so a failed release leaves it alone. It is a record, not a condition: if the bucket cannot be reached, a full release stands all the same, because undoing it would end the games already begun on it. The server then tries again each minute, which also makes up for a power cut. A new server always installs what the pointer names. For the very first bundle, the workflow runs in upload-only mode and the owner sets the pointer with `deploy.sh`.

| | Page only | Full |
| --- | --- | --- |
| Allowed when | Nothing in `backend/` or `protocol.ts` differs from the running release | Always |
| What happens | New files are copied beside the old ones: audio, then its manifest, then `index.html` last. No restart | The new release starts beside the old one, and is checked. Then new visitors are sent to it, and the old one finishes its games |
| Games in progress | **Continue** | **Continue** on the old release, for up to 6 hours |
| If it fails | The previous page returns | Before the switch, the old release was never touched. After it, visitors are sent back, and any game already begun on the new release is left to finish |

### Two releases side by side
The machine has two slots, `a` and `b`, each with its own copy of the server and page. A small **front desk** program holds port 8080 and sends each visitor to the right one. It keeps nothing itself:
- A file, `/srv/tgw/current`, names the slot that gets new visitors and new games. It is read for every request, so switching is replacing one file.
- The first letter of a room's code says which slot the room is in, so `/play/CODE` and `/ws?room=CODE` always reach the server that holds the room, with the page that belongs to it.

A full release goes like this:
1. Refuse if the spare slot still has rooms from the release before last, and say how many. The owner can wait, or tick **force**, which ends those games. It never ends games on the current release.
2. Start the new release in the spare slot. Wait until it is healthy and serves its own page.
3. If the front desk program or its settings have changed, restart it. Players drop for a moment and return to their seats by themselves. This is rare, as the program is built to be identical until its own code or Go changes.
4. Switch, check again through the front desk, and move the `current` pointer in the bucket.
5. Retire the old release. A table there that asks to play again is moved to the new release, under a new code. The old code goes on working: the older server sends whoever uses it to the new table, and once that one has closed, the newer server does.

Every minute the server looks whether the retired release can close. It closes with its last room, or after 6 hours, and its players are told 10 minutes before. Whoever comes back or joins after that is told too. An abandoned room closes itself after 10 minutes, or 10 minutes after the end of a pause, which lasts 30 at most. It goes sooner if its creator's address has as many games open as it may and wants another: after 1 minute, or 5 during a pause.

- **What still ends games:** force, the 6 hours, a reboot for an OS update after 14 nights put off, replacing the server, and a crash.
- **Why only two:** memory. The micro has 1 GB, of which the system and its two agents need about 250 MB. Each game server may use 240 MB and the front desk 220 MB. Measured on a desktop, a player costs about 0.1 MB in the game server and 0.13 MB at the front desk, so the 1,200 players of two full releases need some 300 MB in all. The front desk lets in 1,500 sockets, about 200 MB, and answers 503 beyond that. A flood is therefore turned away, instead of using up the memory of the one program that every player depends on. People who stop reading cost more, but only for the 10 seconds until they are cut off, and no more the longer they take: the server keeps the state that is on its way to each of them, of up to 82 KB, and the newest one, which the whole table shares. With all 600 people in 100 full rooms stopped at once that came to about 100 MB (measured on 31 December 2026), or 1 MB a room.
- **OS updates:** at first boot and nightly at 04:30, unless either release has a room or a connection open. A server that runs but does not answer counts as busy. The check is made again just before a reboot in case a game began during the update. A reboot that is put off is tried again the next night. The command is `dnf upgrade --releasever=latest`, then a reboot if needed. Without that flag each image is [locked to its own version](https://docs.aws.amazon.com/linux/al2023/ug/deterministic-upgrades-usage.html) and reports "Nothing to do". After 14 nights put off it goes ahead.
- **Code updates:** Dependabot covers Go, npm and Actions. `govulncheck` runs with the tests and weekly on `main`. Aim to release a reachable high-severity fix within 7 days.

## 8. Health, restarts, logs and alarms
| Failure | Response |
| --- | --- |
| Game or front desk crashes | systemd restarts it within seconds. A front desk that restarts loses no games |
| Either hangs | A local timer checks `/healthz` on each every 20 seconds and restarts the one that failed three times |
| A release is cut off half way | The front desk goes on with whichever slot `/srv/tgw/current` names. The minutely check closes the other once it is empty |
| Reboot | Only the current release starts again |
| AWS hardware fault | EC2 automatic recovery, on by default, keeps the same address |
| Server beyond repair, or zone lost | Owner flips `ActiveSubnet` |

- **Heartbeat:** once a minute the server requests the public `https://<domain>/healthz` and logs the result, with the OS version and days since the last successful update. This tests DNS, certificate, CloudFront, origin key, front desk and current release together. It does not see a retired release that is in trouble; the watchdog does. Route 53 health checks would use 1.3 million requests a month, more than the plan's allowance.
- **Logs:** each slot, the front desk and the scripts write to their own files, and the CloudWatch agent sends them on, kept 30 days. The copies on the server go within 30 days too, as the privacy page promises. They hold no personal data. Besides the activity counts there is a line now and then with what the tables taught us: how many turns people took, the seconds those took in all, and how many chose each answer to the two questions after a game. The Free plan has no CloudFront access logs.
- **London alarms, by email:** (1) no good heartbeat for 5 minutes, with [missing data treated as failure](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/alarms-and-missing-data.html) so a dead server still raises it; (2) players turned away because either release is full; (3) processor credits low while the processor is busy, as a new server starts with none; (4) no successful OS update for 16 days.
- **us-east-1 alarms:** (5) over 3 GB, or (6) over 30,000 requests, in one hour through CloudFront; (7) over 10 GB in a day, for a slow leak that stays under the hourly line. AWS's own 50% email may come too late. All seven alarms fit the free allowance.

## 9. Cost and abuse controls
- **Free plan:** no overage for CloudFront or the firewall. AWS may slow delivery after unusually heavy use. **DNS is the exception:** past 1 million non-alias lookups a month, AWS can move the zone to normal pricing. So use alias records, no wildcards, and let the $20 budget alert (50% and 100% actual, 100% forecast) catch the rest. It lags by hours and is not a cap.
- **Processor credits in `standard` mode:** the server slows down instead of billing extra.
- **Firewall:** two of the five rules allowed: a block list, empty until needed, and at most 2,000 requests in 5 minutes from one address. The Free plan refuses rules that match on the path, so `/audio/` and `/ws` have no closer limit of their own; the server limits its own sockets.

| Rule | Start with, per address in 5 minutes | Why |
| --- | --- | --- |
| Block list | Empty | Ready for an incident |
| Everything | 2,000 | Six phones behind one home address need up to about 1,000 on a first visit |

- These limits slow one abuser; they **do not guarantee the allowance**. One address inside them can still pull nearly 5 GB in 5 minutes by asking for the largest music file each time, which sets off alarm 5. Game traffic is held back by the server itself: a table is sent at most two updates a second once a short burst is spent, and everyone at one address shares 20 messages a second, plus one a second kept for each seated player so a neighbour cannot lock them out. In a test, one address flooding five full rooms got 1.3 MB a second, uncompressed. If alarm 5, 6 or 7 fires, add the address to the block list or block the country.
- **Filling the server:** each address may hold 30 connections (120 for an IPv6 /48), counted at the front desk for both releases together. Each can hold a room, so four addresses could take all 100. So the server caps open rooms at 5 per address (for IPv6, 5 per /64 and 20 per /48), which raises that to 20. A table that moved from an older release counts towards nobody, as it took a whole game to earn. If alarm 2 fires, block the addresses.
- **While two releases run,** each server counts for itself how often an address tries to create or enter a room, and its messages. So those two limits double, for 6 hours at most. The limit on connections does not double, and the older release opens no new rooms.

## 10. What was built
1. **Server (`backend/`):** the origin key check, the activity line written every minute even at zero, the cap on open rooms per address, the front desk, and moving a table to a newer release.
2. **Reload after a release (`frontend/`):** an open tab checks for a newer page once its rejoin has been answered, and carries any "game has ended" message across the reload.
3. **Privacy page (`/privacy`):** what is held, for how long, and a contact address. Firewall request sampling, which [shows visitor addresses for three hours](https://docs.aws.amazon.com/waf/latest/developerguide/web-acl-testing-view-sample.html), stays off except during an incident.
4. **`infra/`:** three templates, the server's scripts and service files, `deploy.sh`, and a rehearsal of each. `deploy.sh` uploads the scripts to a part of the bucket GitHub cannot write, and the boot script checks their hash. It uses one named profile and refuses any AWS account but the game's.
5. **`.github/`:** `check.yml` (tests, build, `cfn-lint`, `shellcheck`, `govulncheck` and the `deploy.sh` rehearsal), `rehearse.yml` (the server rehearsal), `release.yml` and Dependabot settings.

The server rehearsal needs Docker and about 20 minutes. `rehearse.yml` runs it in GitHub when `infra/server/`, `infra/rehearsal/`, `game.yaml` or the front desk changes. No Dockerfile is needed for the game itself.

## 11. Build steps
The game has been live since December 2026, so these steps are kept as the record of how it was set up.

| Step | How it is checked |
| --- | --- |
| 1. Owner makes the decisions in section 13 | Written down |
| 2. Repo changes from section 10. **Done** | Tests pass. The server rehearsal passes: full and page-only releases during a game, failed releases that leave the games and the pointer alone, and an older release that closes by itself |
| 3. Write the templates. **Done** | `cfn-lint` passes for both regions; the reviewers' findings are dealt with |
| 4. Owner sets up the AWS account **on the Paid plan**, with a passkey on root, no root access keys, and a separate daily user with a passkey. Command-line access uses `aws login`, which gives temporary credentials. Passkey on GitHub too, with Dependabot alerts and security updates turned on. **The account and its budget alert exist** | `deploy.sh` accepts the profile and refuses any other account |
| 5. Create the hosted zone and copy every existing DNS record into it, above all the email ones (MX and TXT). Then the owner sets the zone's four name servers at GoDaddy, with transfer lock, auto-renew and contact privacy on. If DNSSEC is on at GoDaddy, turn it off first | It resolves to the zone's name servers, and there is only one zone |
| 6. Deploy `foundation`; create the origin key; upload the first bundle and set the pointer | `main` can upload; another branch is refused; overwriting a bundle is refused |
| 7. Deploy `game` | Stack reports healthy, which also proves the arm64 build and the server's permissions. A page-only release works, which proves that SSM passes its values. Logs arrive. Port 8080 does not answer from home. The game's user cannot reach the metadata address. The OS version is newer than the image's. The heartbeat alarm emails, as the public site does not exist yet |
| 8. Deploy `edge` | The plan is active **and lists the zone**. Headers match a local run; an unknown page gives the game, a missing file 404. A request without the key gets 403. Two requests with different cookies both hit the cache. The alarm clears |
| 9. Test play | A phone and a laptop finish a game. One socket stays open 90 minutes. Two networks count as two visitors. Several devices on one address stay under the limits. Change one track, release, and hear the new one |
| 10. Test failure | Kill the process, freeze it, block the heartbeat, and stop the whole server: it recovers or emails. Release, roll back, then flip `ActiveSubnet` and back |
| 11. Load test with the existing script | Processor and memory at 200 full rooms, 100 in each of two releases; adjust `MAX_ROOMS` or size |
| 12. Turn on termination protection | Shown on all three stacks |

## 12. Risks
| Risk | Answer |
| --- | --- |
| Free plan refused | It is [open to paid accounts only](https://docs.aws.amazon.com/PricingPlanManager/latest/UserGuide/plans.html), hence step 4. If still refused, do not go live. Pay as you go is free to 1 TB a month, then uncapped: 10 TB pulled by a script costs about $770. Use it only with the firewall kept (about $10 a month, so about $23 in all) and an alarm that switches the distribution off automatically, tested once |
| The Free plan's feature list does not name custom origin headers (**unconfirmed**). It did refuse firewall rules by path, on 27 December 2026 | Step 8 shows it. Header fallback: a firewall rule can insert the header, which the plan does list |
| How WebSocket traffic counts towards the allowance is **unconfirmed** | Watch the console's usage figure during step 9 |
| A CloudFront change might drop live sockets (**unconfirmed**) | Change `edge` only when nobody is playing. Clients reconnect and keep their seats |
| Sudden hardware loss leaves players frozen until the browser notices | Rare. A silence check in the client would fix it later |
| Deleting `edge` might stall: AWS's pages disagree on whether a Free plan cancels at once (**unconfirmed**) | Only matters when closing the site |
| Free plan stops fitting: about 6,600 new visitors a month at 15 MB each | Pro at $15 allows 50 TB and 10 million requests. Change tier in the console, then match the template; CloudFormation cannot do it |
| A nightly OS update breaks something | The heartbeat alarm fires. Flip `ActiveSubnet`; if the same update breaks the new server, pin an earlier OS version |
| One visitor might get round the firewall's limits by changing IPv6 address (**unconfirmed**) | The server's own limits group IPv6 addresses. If it happens, block the range |

## 13. Decisions only you can make
| Decision | My recommendation |
| --- | --- |
| Accept that a server restart ends games? | Yes. Releases no longer restart the server that holds a game, so this leaves crashes and reboots. Saving games would be a feature, not a hosting change |
| Which AWS account? | **Decided:** the owner's personal account, outside any organisation, which other projects may share later. Everything of the game's is named `tgw-` and labelled `Project=to-good-wealth`. Its root email must not be used by another AWS account, and should not be on the game's own domain. Choose the "advanced" sign-up, because the simple one ties you to one region and has no firewall for CloudFront. Choose the Paid plan |
| Buy `togoodwealth.com`? | **Done:** registered at GoDaddy. It can stay there; only the name servers move to Route 53, at go-live |
| Which email for the account, alerts and privacy page? | **Decided** for alerts: one on the game's own domain. It still works when the server is down, because Google handles the mail, but losing the domain or its DNS zone would silence it. The privacy page shows `hello@togoodwealth.com`, so that mailbox must exist before launch |
| Who does the privacy page say runs the game? | **Decided:** Flynn Robinson, who makes things as FLYNNINC, which is not a registered business |
| Fixed bill or fully private server? | **Decided:** fixed bill (design A), with the budget alert at $20 a month |
| Who may release? | Only you, by button. Whoever has write access to the repository could press it, so nobody else has that |

## Other sources
- CloudFront: [plan subscription](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-pricingplanmanager-subscription.html), [WebSockets](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/distribution-working-with.websockets.html), [edge function limits](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/edge-function-restrictions-all.html), [address list](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/LocationsOfEdgeServers.html), [metrics](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/programming-cloudwatch-metrics.html), [pay-as-you-go prices](https://aws.amazon.com/cloudfront/pricing/pay-as-you-go/), [firewall prices](https://aws.amazon.com/waf/pricing/), [rate rules](https://docs.aws.amazon.com/waf/latest/developerguide/waf-rule-statement-type-rate-based-high-level-settings.html)
- Server: [London price list](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonEC2/current/eu-west-2/index.csv), [credit modes](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/burstable-performance-instances-standard-mode-concepts.html), [automatic recovery](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-recover.html), [waiting for a healthy server](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-attribute-creationpolicy.html)
- Other designs: [Fargate](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/service_definition_parameters.html), [Lightsail](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-container-services-deployments.html), [App Runner](https://docs.aws.amazon.com/apprunner/latest/dg/apprunner-availability-change.html), [ECS Express Mode](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/express-service-work.html)
- Domain and accounts: [domain prices](https://d32ze2gidvkk54.cloudfront.net/Amazon_Route_53_Domain_Registration_Pricing_20140731.pdf), [health check rate](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/health-checks-creating-values.html), [account sign-up](https://docs.aws.amazon.com/accounts/latest/reference/sign-up-for-aws.html), [`aws login`](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html), [GitHub sign-in to AWS](https://docs.github.com/en/actions/reference/security/oidc), [pinning actions](https://docs.github.com/en/actions/reference/security/secure-use)
