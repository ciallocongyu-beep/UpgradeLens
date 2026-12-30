# Immich migration evidence

Reviewed 2026-12-30. This snapshot covers selected changes between v1.131.0 and v4.0.1. Check [all releases](https://github.com/immich-app/immich/releases) for installation-specific notes.

- The [backup guide](https://docs.immich.app/administration/backup-and-restore/) distinguishes database metadata from the media files.
- [TypeORM migration](https://docs.immich.app/errors/#typeorm-upgrade) requires a successful start in the bridge range before 1.137. The upstream recommendation is 1.132.3. Some installations at 1.131.0 and earlier have problems with 1.136.0. The guide conservatively flags sources on the 1.131 line.
- [1.133 client changes](https://github.com/immich-app/immich/discussions/18429) affect older clients. [1.137 deployment notes](https://github.com/immich-app/immich/discussions/20481) make the template media path change optional. Review [path consistency](https://docs.immich.app/errors/#inconsistent-media-location) before touching existing mounts.
- The [v3 migration guide](https://immich.app/blog/v3-migration) lists removed environment keys, extension support, processor requirements and integration changes. The [upgrade guide](https://docs.immich.app/install/upgrading/) covers the VectorChord transition. A variable or image name alone cannot prove the database was migrated.
- The [v4 migration guide](https://immich.app/blog/v4-migration) describes client compatibility, new configuration behavior and optional PostgreSQL migration. The planner only lists known mandatory stops. It cannot certify a direct jump across majors.
