# UpgradeLens

**选择当前版本和目标版本，查看必须经过的中转版本、需要修改的配置和每一步的官方依据。**

[在线试用](https://upgradelens-planner.bravebench16.chatgpt.site/#project=immich&from=1.131.0&to=1.137.0&lang=zh) · [下载离线版](https://github.com/ciallocongyu-beep/UpgradeLens/releases/latest/download/UpgradeLens.html) · [English](README.md) · [贡献指南](CONTRIBUTING.md)

例如，将 Immich 从 `1.131.0` 升至 `1.137.0` 时，中间需要完成一次数据库迁移。[官方建议](https://docs.immich.app/errors/#typeorm-upgrade)先在 `1.132.3` 成功启动。UpgradeLens 会把这个要求直接标在升级路线上。

## 可以试试这些路径

| 项目 | 已整理范围 | 检查内容 |
| --- | --- | --- |
| [Immich](https://upgradelens-planner.bravebench16.chatgpt.site/#project=immich&from=1.131.0&to=1.137.0&lang=zh) | 1.131.0 至 4.0.1 的部分变更 | 数据库中转、客户端兼容性、向量扩展及旧环境变量 |
| [GitLab 自托管版](https://upgradelens-planner.bravebench16.chatgpt.site/#project=gitlab&from=17.11.7&to=18.8.11&lang=zh) | 17.5 至 19.7 | 中转版本、后台迁移、PostgreSQL 和系统要求 |
| [Nextcloud Server](https://upgradelens-planner.bravebench16.chatgpt.site/#project=nextcloud&from=31.0.14&to=35.0.4&lang=zh) | 29 至 35 | 补丁顺序、逐代升级、PHP 与数据库兼容性 |

规则按核查日期打包，离线版不会自动刷新。请核对[规则来源](docs/sources)、途经版本的发布说明和可用补丁。工具只能提示已整理的已知问题，不能保证升级成功，也不会连接你的服务器或执行升级。

## 网页和离线版

选择项目后，从下拉框选择或手动输入三段式稳定版本号。展开清单条目可查看说明和官方依据。未加载配置时会在本机保留勾选进度。可导出 Markdown、JSON，或通过打印保存 PDF。分享链接只包含项目、版本和语言。

下载 `UpgradeLens.html` 后双击即可使用，无需安装、登录或 API 密钥。页面底部可下载源码。访问官方参考链接需要联网。

## 检查配置

点击「检查本地文件」并选择「试用示例配置」，即可看到本地配置与新旧模板的差异。使用自己的文件时，先选当前配置，再按需选择拟部署的文件和改动前的官方模板。检查结果中会标出有关行号。

只接受同类 Compose 文件或按行书写的 `.env` 文件，每个最多 256 KiB。文件仅在内存中处理。导出报告不包含配置原文、路径或变量值，但可能包含软件版本、问题类型和行号，请确认后再分享。程序不加载外部配置，不运行 Shell，不访问 Docker 守护进程。高级挂载、变量展开、实际存储路径等仍需人工核实。暂不接受 YAML 别名和重复键。

## 命令行

下载 [upgradelens.cjs](https://github.com/ciallocongyu-beep/UpgradeLens/releases/latest/download/upgradelens.cjs)，使用 Node.js 22.12 或更高版本运行。单文件已经内置依赖。

```sh
node upgradelens.cjs list
node upgradelens.cjs immich 1.131.0 1.137.0 --lang zh
node upgradelens.cjs nextcloud 31.0.14 35.0.4 --json --lang zh
```

从源码目录运行下面的合成示例，预期会发现数据库存储位置冲突，退出码为 2。

```sh
node dist/cli.cjs immich 1.131.0 1.137.0 --config examples/current.yml --candidate examples/proposed.yml --base examples/original.yml --lang zh
```

退出码 0 表示已生成计划且未发现已知阻塞，1 表示输入错误，2 表示已发现阻塞。返回 0 时也需要逐项核实升级要求。

[GitHub Actions 与嵌入示例](README.md#github-actions) · [提交新规则](https://github.com/ciallocongyu-beep/UpgradeLens/issues/new?template=rule.yml) · [MIT 许可证](LICENSE)
