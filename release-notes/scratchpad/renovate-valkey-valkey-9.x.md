## Valkey image 9

- Surfaces: k8s
- Change: Local Docker Compose, the keyvaldb Deployment, and the test Valkey container move
  from `valkey/valkey:7-alpine` to `valkey/valkey:9-alpine`. The tag currently resolves to
  Valkey 9.2.1. Startup stays `valkey-server --requirepass`, and the process listens on all
  interfaces. The APIs keep using ioredis for PING, SET with EX and NX, INCR, and PEXPIRE.
  Valkey 9 loads an existing Valkey 7 dump. The next save uses RDB version 81 (`VALKEY081`),
  which Valkey 7 cannot read.
- Who notices: Operators who run local Valkey, test Valkey, or the keyvaldb deployment after
  the cluster syncs.
- Operator steps: Merge so Argo CD can sync the keyvaldb image. Recreate local and test
  Valkey containers so they pull `valkey/valkey:9-alpine`. Do not roll the image back to 7
  after the new process has saved `/data`. No dump or restore is required to upgrade.
