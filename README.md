# 合同审阅编辑台

编辑合同条款，批注风险点与修改建议，保存后可按版本对照审阅结果。

界面使用 Vue 3 + Vite + TypeScript。业务数据由
`frontend/src/data/` 下的本地数据层提供：首次打开用示例数据播种，之后的登记、筛选与状态流转
结果都持久化在浏览器 `localStorage` 里，刷新或重开浏览器都还在。dev server 已关掉自动打开页面，
启动后按终端打印的地址手工打开。

## 目录结构

```text
.
├── frontend/                 Vue 3 + Vite + TypeScript 前端（唯一运行单元）
│   ├── src/views/WorkbenchView.vue|tsx  全部模块共享工作台
│   ├── src/domain/           每个模块独立数据计算与状态逻辑
│   ├── src/api/local-service.ts   本地数据服务：列表、筛选、动作流转、导出
│   ├── src/data/             模块元数据 / 示例数据 / localStorage 持久化
│   └── vite.config.ts        dev server 配置（open: false，无 /api 代理）
├── .gitignore
└── docker-compose.yml
```

## 启动

```bash
cd frontend
npm ci
npm run dev
```

前端默认监听 `http://127.0.0.1:5173/`，dev server 不会自动打开浏览器，需要自己访问。

生产构建：

```bash
cd frontend
npm run build
```

发布目录固定为 `frontend/dist/`：无论是否开启内部调试，里面都只有页面与脚本，
不含调试映射，公开脚本也不带 `sourceMappingURL` 引用。

内部排障构建：

```bash
cd frontend
INTERNAL_DEBUG=1 npm run build
```

调试映射（`.map`）只写入私有目录 `frontend/debug-maps/`，与发布目录分开交接。
映射文件名与发布资源共用同一内容哈希（版本凭据），办理故障单时按故障来自的
入口和版本找到对应映射，即可定位到原始位置；旧版本的映射不会被后续构建清掉，
已登记故障单里记录的版本凭据始终有效。

## 业务模块

| 模块 | 目录 | 业务对象 | 主要字段 |
| --- | --- | --- | --- |
| 条款编辑 | `clause` | 条款编辑 | 条款标题、条款正文、文档编号 |
| 风险标注 | `risk` | 风险标注 | 条款编号、风险等级、风险说明 |
| 修改建议 | `revision` | 修改建议 | 条款编号、原条款摘录、修改后文本 |
| 版本对照 | `diff` | 版本对照 | 文档编号、旧版编号、新版编号 |
| 签约主体 | `party` | 签约主体 | 主体名称、统一信用代码、法定代表人 |
| 审批流转 | `approval` | 审批流转 | 文档编号、审批节点、审批意见 |
| 合同模板 | `template` | 合同模板 | 模板名称、适用类型、默认条款 |
| 谈判记录 | `negotiation` | 谈判记录 | 文档编号、对方立场、我方回复 |
| 签署登记 | `signing` | 签署登记 | 文档编号、签署方式、签署日期 |
| 归档管理 | `archive` | 归档管理 | 归档编号、保存期限、归档位置 |
| 补充协议 | `amend` | 补充协议 | 主合同编号、补充内容、生效条件 |
| 到期提醒 | `expiry` | 到期提醒 | 文档编号、到期日期、续约意向 |
| 争议记录 | `dispute` | 争议记录 | 文档编号、争议条款、当前状态 |
| 见证记录 | `witness` | 见证记录 | 见证编号、见证人、见证日期 |
| 合规审查 | `compliance` | 合规审查 | 文档编号、审查结论、审查日期 |
| 用印登记 | `seal` | 用印登记 | 印章类型、用印日期、用印事由 |
| 案件交接 | `handover` | 案件交接 | 文档编号、交接律师、接手律师 |
| 审阅汇总 | `summary` | 审阅汇总 | 总体评价、关键风险、汇总结论 |

## 约定

- 所有模块共享 `frontend/src/views/WorkbenchView.vue|tsx`，读写统一走
  `frontend/src/api/local-service.ts`。
- 字段、状态、动作与流转目标集中在 `frontend/src/data/modules.ts`；示例数据在
  `frontend/src/data/seed.ts`。
- 状态流转由 `local-service.ts` 统一落盘，模块级字段校验和动作规则在
  `frontend/src/domain/<模块>.ts`，共享页面不写业务判断。
- 想回到初始数据：清掉浏览器里 `contract-review-desk:entries` 这一项，或调用 `resetModule(模块)`。
