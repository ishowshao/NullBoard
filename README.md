# NullBoard · 清空待办局

**努力工作，直到所有工作都不存在。**

[立即试玩 / Play now](https://ishowshao.github.io/NullBoard/)

直接玩经典 4×4，或在首页点「查看今日派单」挑战最少 6 步的全员抄送题，无需安装或先通关。

NullBoard is now a tiny, static puzzle game about making work disappear. Click a square to toggle it and its orthogonal neighbors. Clear all 16 squares, survive five departments, and become the Chief Nothing Officer. No timer, account, backend, or telemetry.

## 怎么玩

- 首页「番外调度台」可直接跳到九种玩法；抽签一轮内不重复，只查看规则、不自动开局，保留所有正在进行的棋盘。

- 点击任意格子，翻转它与上下左右相邻格子；空格也可以点。
- 可开启「演练模式」：先选格查看连锁翻转与待办增减，再「执行这一步」或取消；反复预览不计步，随时可关闭回到直接点击。求助后可点「演练建议一步」，直接预览同事建议的连锁翻转，不会替你走棋。可主动勾选「显示最少还要几步」，比较预览前后的最短解距离，不显示答案坐标。可「记为对照步」再选另一格，比较两步各自走出后的待办（及可选的最少剩余步数）；只看不走，不写入存档。从建议进入演练时，键盘焦点停在预览摘要，按 Tab 可执行，再按一次可取消。
- 全部变成「空」即可过关，五关通关可重新入职。
- 可以无限撤销、重开本关，也可点「求助同事」获得一步提示；无计时压力，手机触控和键盘 方向键 / Tab / Enter / 空格均可操作。
- 撤销后可点「重做」逐步恢复，方便来回比较解法；键盘用尽可撤销／重做的步数时，焦点会移到另一个按钮；重做通关仍聚焦结果。正式走出新的一步、重开、换题或读取存档会清空重做分支。演练预览和博物馆往返不会清空；重做分支不写入存档。
- 清空最后一格后，焦点移到通关结果；用 Tab 可继续前往下一关或番外。
- 通关后显示该关最少步数，可重开挑战；提示可用，撤销不计入步数。
- 五关通关后解锁「临时加班」：主动抽取随机可解的 3–4 步小谜题，清空后可再抽新局。重开保留同一份待办，也可随时重新入职回到第一关。
- 五关通关也可选择「全员抄送」番外：点击一次翻转整行和整列，共七格，交点只翻一次。随机题最少 3–4 步，提示和演练会遵循新规则；清空后可继续抽题或换回经典加班。
- 首页的「缩编委员会」是独立 3×3 全员抄送小局：每步翻五格，最少三步，不替换主棋盘或存档。通关后可选看为什么有些 3×3 棋盘无解。三步通关后，若剩下的格子还有解，可选「换一批人」：用没点过的格子再三步清空。
- 首页的[「单线审批」](https://ishowshao.github.io/NullBoard/?challenge=route)：从收件出发，按上下左右相邻路线依次经过 19 格，每个部门只签一次，绕开休假部门，最后发件。卡住可撤销、重开和退出，回执不透露路线，不动主棋盘或存档。可在开局前或走棋中展开「抄到纸上 · 空白审批单」，截图或手动复制固定题面，离线画出 18 次交接；不含已走路线。
- 首页的[「工单归档」](https://ishowshao.github.io/NullBoard/?challenge=pairs)：八张工单排成队，选择相邻两张，同类注销、异类交换；每次计一步，六步轻量、八步标准或十步硬核三档可选；选择只预览，开始才接单。可撤销、重开、退出，手动分享同题链接与回执；完成一档即盖章，可主动接着玩未完成的档位，三档全清解锁手动分享证书。盖章仅本次访问有效，主棋盘与存档不受影响。走棋中可主动「检查剩余步数（不剧透）」，只判断现有额度能否清空，不提示走法、不计步；走棋、撤销或重开后清除旧判断。三档均可展开「抄到纸上 · 归档交接单」，记下每步当前相邻工单左侧编号，在独立核对框检查记录；不动棋盘、盖章或存档。
- 首页的[「双账核对」](https://ishowshao.github.io/NullBoard/?challenge=ledger)：每个格子有 A、B 两个状态，一次点按同时按经典及全员抄送规则改动两本账。五步内两账归零才下班，可撤销、重开和退出，不改主棋盘或存档。
- 首页的[「轮流签字」](https://ishowshao.github.io/NullBoard/?challenge=alternating)：全员抄送规则不变，但 A、B 组必须轮流点自己组的格子，八步内全局清空。不当班的点击不计步，撤销会恢复上一轮签字权，重开或退出不影响原局。
- 首页还有「最后一张工单」：全员抄送棋盘只亮一格，却要七步清空。七步用尽可撤销或重开，退出不影响原局。
- 展开「最后一张工单」也可玩「待办熔断」：同题最快 6 步；若全程最多 7 项待办，最快 8 步。新增「六步低峰」同时限制 6 步和峰值最多 8 项，额度用完可撤销。可开启「熔断演练」，先看翻转与待办总数，执行才计步。触发熔断不计步，换目标、退出均不影响原局。可手动复制[同题邀请](https://ishowshao.github.io/NullBoard/?challenge=queue)，打开后直接选目标，不会自动开局。
- 通关后也可挑战「斜向会签」：点击翻转穿过该格的两条完整斜线，交点只翻一次，翻转格数随位置而异。保留提示、演练、撤销及存档。首页也可展开「斜向会签练习」，不必先通关，直接抽取 3–4 步或 5–6 步题；练完可返回原棋盘，保留原局步数、撤销／重做和正在比较的两步；返回点只在当前页面有效，不覆盖本机存档。
- 首页的[「分组下班」](https://ishowshao.github.io/NullBoard/?challenge=department)：两组各四项待办，只需清空选定的两列，点任意格仍按全员抄送翻转；另一组可以留着待办。选目标才开始，可撤销、重开、退出，通关后再试另一组，不影响原局。
- 「斜向会签练习」里还有固定题「公章作废」：用两条斜线消掉印章形的待办，最少 4 步。每次打开同一题，练完可回到原棋盘。不用先通关，在练习入口展开「邀请朋友玩『公章作废』」即可手动复制[同题链接](https://ishowshao.github.io/NullBoard/?challenge=stamp)，通关后仍可分享作废回执。打开邀请不会自动换棋盘。
- 「斜向会签练习」也有「全局审计」固定题：从 16 格全亮开始，最少 6 步。可打开不透露坐标的「审计思路提示」，或开启「分组审计」查看棋盘的 A／B 标记与各组剩余待办，不必先通关。可手动复制[同题链接](https://ishowshao.github.io/NullBoard/?challenge=audit)，完成后可分享审计回执；打开链接需明确开始，不自动换棋盘。
- 「斜向会签练习」的「只剩一行」是另一道固定六步题：开局仅第二行亮着，第一步却无法减少待办。可用演练和分组找思路；练完能回到原棋盘。
- 「越忙越快」是斜向会签固定两步题：四项待办，走得少和待办变少不一定是同一件事。可先演练，再决定走哪步。也可主动选「两步限额」：两步没清空就停手，撤销返还额度，重开可再试；限额不写进存档。
- 「哪张能下班？」把两份各有四项待办的棋盘放在一起：先判断哪张能清空，再按需查看理由；仅主动开始才会换题。
- 通关后可选择下一份工作量：「轻松摸鱼」最少 3–4 步，或「硬核加班」最少 5–6 步；三种番外都支持，只在抽新题时生效，撤销与同题重开不换题。
- 「今日派单」可从首页直接领取同日同题的硬核「全员抄送」，最少 6 步，无需先通关；按新加坡日期每日换题，不打断正在玩的棋盘。同日重新领取仍是同一道题，切换会重开当前局；可点「前往本机存档」跳到留档处，手动保存后返回派单。跳转本身不存档、不换题。
- 「补班档案」可选择过去七天的日期题，用「前一天／后一天」逐日翻阅，不必反复打开日期菜单；保持硬核全员抄送规则；选日期不会换题，主动领取才重开当前局。同一日期始终同题，可补玩或挑战更少步数。
- 领取日期题后可展开「抄到纸上」，抄下起始棋盘和规则，或手动复制含同题链接的纯文字；不透露走法。
- 完成「今日派单」或档案题后，可展开「分享下班回执」手动复制派单日期、用时步数、最少步数和同题试玩链接。朋友打开后可主动领取同一棋盘，即使该日期已不在七日档案里。日期以实际领取的棋局为准，并随新存档保留；旧存档仍可读取，不猜测旧局日期。
- 日期题通关后，可点「继续补班」接着玩过去七天里最近一份本次页面尚未清空的六步题；只在点按后换题，不改本机存档。每道题在本次打开页面内记住最少步数，重开同题可挑战自己；刷新清空纪录，不写入存档，也不上传。
- 可在「摸鱼留档处」主动保存一份本机进度，保留关卡、番外规则及棋盘、撤销记录、难度和演练开关。刷新仍从第一关开始，点「读取存档」才继续；可随时覆盖或删除。仅保存在此浏览器，不上传、不自动保存，清理浏览器数据会丢失。
- 旧版假工具与虚无证书仍可通过页脚「博物馆」体验，返回时保留本局。

2026-11-02 起每日小步扩展可玩体验，并发布到现有 GitHub Pages。以下保留旧版博物馆说明，运行与贡献命令仍适用。

---

# NullBoard Pro Max

**Zero tasks. Zero pressure. 50% more nothing.**

A tiny, satirical project management app for developers who have had enough project management. Five convincing buttons. Five different ways to accomplish absolutely nothing.

一款完全没有功能的项目管理工具，专为不打算做任何事的开发者而生。五个看起来很有用的按钮，各有一句认真敷衍你的笑话。

## Online demo / 在线试玩

**[Open the game / 打开游戏 →](https://ishowshao.github.io/NullBoard/)**

Open the game and choose the museum button in the footer. Try all five buttons inside to unlock your Certificate of Nothing. No installation or account needed.

打开游戏后，点页脚「参观旧版无用工具博物馆」。无需安装或注册，试遍馆内五个按钮即可解锁「虚无证书」。

## Try the joke in 30 seconds / 30 秒看懂这个玩笑

- Create a new task → “Task created in a parallel universe. This one remains beautifully empty.”
- Add tags → Even #nothing is too much commitment.
- Collaborate with team → Perfect alignment on doing nothing. No invitations sent.
- Save your progress → Your imagination is the database.
- ✨ Premium AI Assistant → Zero tokens. Zero tasks. Maximum confidence.

The dark/light switch actually works. So do the keyboard controls: Tab to a button, press Enter or Space, then Escape or “Accept defeat” to dismiss the joke and return to its button. Every control has a visible keyboard-focus outline and a minimum 44px height.

明暗主题切换是真的，键盘操作也是真的。用 Tab 选中按钮，Enter 或空格打开笑话，Escape 或 “Accept defeat” 关闭提示并返回原按钮。

Found a punchline worth sharing? Choose “Copy this joke” to copy it with the NullBoard name and repository link, so friends can find the original joke. Nothing is posted automatically. Prefer to copy by hand? “Copy manually” reveals the full text without requesting clipboard access, even while an earlier copy is still pending. If your browser blocks clipboard access, a read-only text field offers the same complete share text for manual copying. Tab into it to select the text.

看到喜欢的笑点，点击 “Copy this joke” 即可复制带项目名称和仓库链接的文案，方便朋友找到原作，不会自动发布到任何平台；也可直接点击 “Copy manually” 展开文案，无需剪贴板权限，即使自动复制仍在等待也可使用。若浏览器不允许复制，会显示包含项目链接的完整只读文案，可用 Tab 选中后手动复制。

## A small reward for doing nothing / 一无所获也有奖

A small discovery counter shows how many different jokes you have tried. Try all five different buttons to unlock “View Certificate of Nothing”: a shareable souvenir for accomplishing absolutely nothing. Repeated clicks on one button do not count. Open it, copy it if you like, or press Escape to get back to doing nothing. The discovery resets on reload; nothing is saved or sent automatically.

页面会提示已发现的不同笑点数量。试遍五个不同的按钮，即可发现「虚无证书」彩蛋：认真尝试，一事无成。可以打开并主动复制分享；重复点击同一个按钮不算，刷新后重新开始，不存储或自动发送任何数据。

## Run locally / 本地运行

You need Node.js and npm. The current checks were run with Node.js 24 and npm 11.

```sh
git clone https://github.com/ishowshao/NullBoard.git
cd NullBoard/nullboard
npm ci
npm start
```

Open [localhost:3000](http://localhost:3000). The runnable app is inside `nullboard/`, not the repository root. No account, backend, API key, or environment file is needed.

打开本地页面即可体验。注意先进入 `nullboard/` 子目录，无需账号、后端、API key 或环境变量文件。

## What is real? / 哪些是真的？

- React + TypeScript, styled with Tailwind CSS and built with Create React App.
- Five distinct punchlines, dark/light themes, keyboard dismissal and focus restoration.
- Responsive layout, local branded icons, and regression tests.
- No real tasks, tags, team invitations, saved progress, or AI calls. Reloading starts fresh, including the theme.

This is a small frontend joke, not a production task manager or an AI service. “Pro Max” is part of the joke, not a paid plan.

这是一个轻量前端玩笑，不是真正的任务管理或 AI 服务；“Pro Max” 不是收费套餐，刷新后也不会保留进度或主题。

## Check a change / 验证改动

Run these from `nullboard/`:

```sh
CI=true npm test -- --watchAll=false --runInBand
npx tsc --noEmit
npx eslint src --max-warnings=0
CI=true npm run build
```

Tests cover the actual jokes, repeated interactions, dismissal, focus, themes and branding. Layout changes also need a real-browser check; DOM tests do not verify pixel layout or replace screen-reader testing.

## Keep nothing interesting / 让“什么也不做”更有趣

Start with [the roadmap](nullboard/ROADMAP.md), [contribution guide](CONTRIBUTING.md), and [development notes](nullboard/README.md). Punchlines live in [`features.ts`](nullboard/src/features.ts); their expected behavior lives in [`App.test.tsx`](nullboard/src/App.test.tsx).

Small jokes, clearer presentation, accessibility fixes and reliable tests are welcome. Keep it lightweight: no real task management, accounts, backend, or data collection. If it made you smile, a Star is a nice way to bookmark the joke.

欢迎贡献笑点、展示体验、无障碍改进和测试。保持轻量，不加入真正的任务管理、账号、后端或数据收集。如果它让你笑了，欢迎用 Star 收藏这个玩笑。
