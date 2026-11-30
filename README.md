# Clash Verge 通用规则

在另一台已经装好 Clash Verge Rev、并且已经有自己订阅和节点的机器上，把这套正在使用的分流规则装回去。订阅地址、节点、uuid、密码不在这个仓库里，留在目标机自己的远程订阅里。

源机器是 Clash Verge Rev，内核 `verge-mihomo`，采集日期 2026-11-30。当前订阅的显示名是「机器3-1」。全局两个文件对所有订阅生效；`active-profile/` 只挂在这个当前订阅的增强槽上。

按下面四步做。每步的完成标准满足后再做下一步。

## 1. 定位配置目录

Clash Verge Rev 的配置目录：

- macOS：`~/Library/Application Support/io.github.clash-verge-rev.clash-verge-rev`
- Windows：`%APPDATA%\io.github.clash-verge-rev.clash-verge-rev`
- Linux：`~/.local/share/io.github.clash-verge-rev.clash-verge-rev`

完成标准：该目录下有 `profiles.yaml`，其中 `items` 含 `uid: Merge`（`file: Merge.yaml`）和 `uid: Script`（`file: Script.js`），并且有一条 `type: remote` 的当前订阅（`current` 指向它）。

## 2. 覆盖全局增强

先把目标机这两个文件复制为同目录下的 `Merge.yaml.bak` 和 `Script.js.bak`。然后用本仓库文件覆盖：

- `global/Merge.yaml` → `<配置目录>/profiles/Merge.yaml`
- `global/Script.js` → `<配置目录>/profiles/Script.js`

文件名保持 `Merge.yaml` 和 `Script.js`。这两个 uid 是全局槽，不要新建第二份，也不要改 `profiles.yaml` 里它们的 `uid` 和 `file`。

完成标准：目标机这两个文件和仓库文件的 SHA-256 一致。

`Merge.yaml` 使用键 `prepend-rules`。`active-profile/rules.yaml` 使用键 `prepend` / `append` / `delete`。两个槽位的键不同，按文件名放进对应槽，不要交叉粘贴。

## 3. 装上当前订阅的附加直连

在 `profiles.yaml` 里找到 `current` 那条 `type: remote`。它的 `option.rules` 和 `option.script` 指向该订阅自己的增强文件，都在 `profiles/` 下。

- 用 `active-profile/rules.yaml` 覆盖 `option.rules` 指向的文件。目标文件里已经有别的 `prepend` 条目时，把仓库里的条目补进去，已存在的保留。
- `option.script` 指向的文件若是空模板（`main` 只 `return config`）或还没有脚本：用 `active-profile/script.js` 覆盖，并让 `option.script` 指向它。`main` 里已经有别的修改时，把 `script.js` 里写入 `nameserver-policy` 的那段放进现有 `main`，放在 `return config` 之前。

`script.js` 的 `extra` 和 `rules.yaml` 的 `prepend` 是同一批域名。全局脚本的国内白名单没有 `turingpic.com`、`new.turingpic.com`、`duitang.com`、`dtstatic.com`、`cancanyanxuan.xyz`，所以这组附加要单独装。要让每条订阅都带这组直连时，对每条 `type: remote` 重复这一步。

完成标准：当前订阅的规则文件 `prepend` 含 `DOMAIN-SUFFIX,turingpic.com,DIRECT` 和 `IP-CIDR,223.5.5.5/32,DIRECT,no-resolve`；当前订阅的脚本会在返回配置前把 `+.turingpic.com` 写到 `223.5.5.5` 和 `119.29.29.29`。

## 4. 重载并核对运行配置

在 Clash Verge 里对当前订阅执行一次重载，让增强链重新生成运行配置。服务模式的运行配置在：

`/Library/Application Support/clash-verge-service/users/<uid>/runtime/config.yaml`

读不到这个文件时，用 Clash Verge 的 external-controller 取当前配置。核对下面六条：

- `mode` 是 `rule`
- `rules` 第一条是 `PROCESS-NAME,claude,REJECT`
- `find-process-mode` 是 `strict`
- `rules` 含 `DOMAIN-SUFFIX,claude.ai,`，目标是一个代理组
- `rules` 含 `RULE-SET,cncidr,DIRECT,no-resolve`，最后一条是 `MATCH,` 加主代理组名
- `dns.enhanced-mode` 是 `fake-ip`，`dns.nameserver` 的两条都带 `#` 和主代理组名

六条都成立才算装完。`PROCESS-NAME` 要能匹配进程，目标机需要开着 TUN。源机器的 `enable_tun_mode` 是开的。

## 全局脚本写进运行配置的规则顺序

`global/Script.js` 的 `main` 会删掉 `prepend-rules` 并重写 `rules`。`Merge.yaml` 里的 `PROCESS-NAME,claude,REJECT` 必须在脚本运行时已经出现在 `rules` 或 `prepend-rules` 里，闸门才会打开。重写后的顺序是：

1. `PROCESS-NAME,claude,REJECT`（闸门开着时）
2. 订阅原规则里其余 `PROCESS-*`
3. 置顶：`DST-PORT` `3478` / `5349` / `19302`，`stun.miwifi.com`，`stun.chat.bilibili.com`，`CORE_CLAUDE_DOMAINS`，关键字 `claude` 和 `anthropic`，`ECOSYSTEM_DOMAINS`
4. 局域网和链路本地地址直连
5. `DOMESTIC_INFRA_DOMAINS` 直连
6. `CHINA_DOMAIN_RULES` 直连
7. `RULE-SET,cncidr,DIRECT,no-resolve`
8. 订阅里剩下的规则（含第 3 步装上的附加直连）
9. `MATCH,<主代理组>`

置顶规则的目标组：订阅原规则里同一类型和同一载荷已经指向一个现存代理组时，沿用那个组；否则用主代理组。

主代理组按这个顺序取配置里第一个存在的名字：`Ganbei-Residential`、`PROXY`、`Proxy`、`节点选择`。都没有时用第一个 `select` 组。再没有时用 `Claude`。目标机没有名为 `Ganbei-Residential` 的组时，脚本会落到后面的名字，不需要为了同名去新建组。

`Claude` 组不存在时由脚本创建。配置里有真实节点时，该组 `include-all: true`，并排除 Direct、Compatible、Pass、Reject。没有真实节点时，该组只剩 `REJECT`。脚本会从 `Claude`、主代理组和 `GLOBAL` 的成员里去掉 `DIRECT`。

`sub-rules` 里匹配 claude / anthropic 的域名规则会被删掉。`mode` 原来是 `direct` 时改成 `rule`。

## DNS、嗅探、国内 IP

脚本把 DNS 写成 fake-ip：IPv4 `198.18.0.1/16`，IPv6 `2001:2::0/64`。默认 DNS 和直连 DNS 使用 `223.5.5.5`、`119.29.29.29`、`https://dns.alidns.com/dns-query`、`https://doh.pub/dns-query`。海外 DNS 是 `https://1.1.1.1/dns-query` 和 `https://8.8.8.8/dns-query`，都走主代理组。`+.cn`、`+.xn--fiqs8s` 和 `DOMESTIC_INFRA_DOMAINS` 走国内 DNS。已有的 `fake-ip-filter` 保留。

嗅探打开 HTTP、TLS、QUIC，并 `override-destination`。

`rule-providers.cncidr` 来自 `https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/cncidr.txt`，间隔 86400 秒。这个地址要能更新，国内 IP 段直连才是满的；规则文件本身仍会留下 `RULE-SET,cncidr,DIRECT,no-resolve`。

域名名单以 `global/Script.js` 顶部的常量为准：`CHINA_DOMAIN_RULES`、`DOMESTIC_INFRA_DOMAINS`、`CORE_CLAUDE_DOMAINS`、`ECOSYSTEM_DOMAINS`、`STUN_PORTS`、`STUN_DOMAINS`、`PREFERRED_GROUP`。改分流时改这些常量，再把 `Script.js` 覆盖回全局脚本槽。
