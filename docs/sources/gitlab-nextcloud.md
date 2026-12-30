# GitLab and Nextcloud upgrade sources

Checked 2026-12-30 UTC. These are release snapshots. Confirm package availability and the latest patch for every stop before scheduling work.

## GitLab Self-Managed 17.5 through 19.7

Follow the [required upgrade stops](https://docs.gitlab.com/update/upgrade_paths/) in order up to the target. Use the latest patch of each selected minor, including the destination. Check the current patch if starting on a required minor. The release notes list the following patches for the stops in this range.

| Major | Required stops in order |
| --- | --- |
| 17 | [17.5.5](https://docs.gitlab.com/releases/17/gitlab-17-5-released/) → [17.8.7](https://docs.gitlab.com/releases/17/gitlab-17-8-released/) → [17.11.7](https://docs.gitlab.com/releases/17/gitlab-17-11-released/) |
| 18 | [18.2.8](https://docs.gitlab.com/releases/18/gitlab-18-2-released/) → [18.5.7](https://docs.gitlab.com/releases/18/gitlab-18-5-released/) → [18.8.11](https://docs.gitlab.com/releases/18/gitlab-18-8-released/) → [18.11.15](https://docs.gitlab.com/releases/18/gitlab-18-11-released/) |
| 19 | [19.2.11](https://docs.gitlab.com/releases/19/gitlab-19-2-released/) → [19.5.11](https://docs.gitlab.com/releases/19/gitlab-19-5-released/) |

GitLab [maintains 19.5, 19.6 and 19.7](https://docs.gitlab.com/policy/maintenance/). Read the [upgrade notes](https://docs.gitlab.com/update/versions/) for every intervening version. [Back up the instance, configuration and secrets](https://docs.gitlab.com/update/plan_your_upgrade/), test recovery and run health checks before and after each upgrade. Wait for [background migrations](https://docs.gitlab.com/update/background_migrations/) to finish before proceeding. Upgrade external Gitaly servers first if deployed.

Check [PostgreSQL compatibility](https://docs.gitlab.com/install/requirements/#postgresql) at each major boundary. GitLab 17 supports 14.14 through 16.x, GitLab 18 supports 16.5 through 17.x and GitLab 19 supports 17.x through 18.x. Linux package users on Ubuntu 20.04 must [migrate the OS before GitLab 19](https://docs.gitlab.com/update/versions/gitlab_19_changes/#linux-package-support-for-ubuntu-2004-discontinued).

## Nextcloud Server 29 through 35

The [stable upgrade guide](https://docs.nextcloud.com/server/stable/admin_manual/maintenance/upgrade.html) requires the latest point release of the current major first. Then install the latest point release of each consecutive major through the target. The [release schedule](https://github.com/nextcloud/server/wiki/Maintenance-and-Release-Schedule) lists 29–32 as end of life and 33–35 as maintained.

`29.0.16 → 30.0.17 → 31.0.14 → 32.0.15 → 33.0.12 → 34.0.7 → 35.0.4`

For archive installs, plan downtime, take a [fresh backup](https://docs.nextcloud.com/server/stable/admin_manual/maintenance/backup.html) before every upgrade, check third-party apps for compatibility and disable them before upgrading. Between majors, run `cron.php` two or three times and confirm background migrations finished. Downgrades are unsupported. Follow the distributor's instructions for packaged installations.

[Nextcloud 33](https://docs.nextcloud.com/server/stable/admin_manual/release_notes/upgrade_to_33.html) drops PHP 8.1 and PostgreSQL 13. [Nextcloud 35](https://docs.nextcloud.com/server/stable/admin_manual/release_notes/upgrade_to_35.html) drops PHP 8.2, MariaDB 10.6 and MySQL 8.0. Its [supported PHP versions](https://docs.nextcloud.com/server/stable/admin_manual/installation/system_requirements.html) are 8.3, 8.4 and 8.5.
