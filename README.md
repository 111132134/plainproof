# Plainproof

“调整后显著提升了观众的观影体验。”

老周坐在第九排。他的写法是“终于能看见最后一行字幕了”。

双击 [index.html](index.html)，试着把左边的样稿念一遍。点一句带下划线的话，右边会说为什么停在这里。你可以删掉“值得注意的是，”这类开场白，把重复的“我们”合成一个，也可以点“保留”。“显著提升”需要你自己补一句观察，程序不会替你编数字。

![校稿纸上的三处批注，右边是当前选择和修改建议](docs/preview.png)

## 换成自己的稿子

打开或拖入一个 UTF-8 的 TXT 或 Markdown 文件，也可以新建后粘贴。校稿设置里每行写一个自己常用过头的词，比如“协同”。点应用后，上下箭头逐处翻看。点“回原文”选中那几个字，直接打字改。撤销和重做可以找回本页最近 45 步，包括误点的保留和切换的稿件。

[试用稿件](examples/field-note.md)里有引语、行内代码和一处重复。默认跳过常见 Markdown 代码块、行内代码、整行引用、行内链接、成对引号和开头的元数据。复杂嵌套、跨行引语和方言会有漏判。连续三句开头相同也可能是你刻意安排的节奏。这里只提供校稿线索，无法判断作者或给文章打分。

- 文件在浏览器内处理，不访问网络。刷新会丢掉当前修改。保存时下载 UTF-8 副本，换行统一为 LF，去掉开头的 BOM。浏览器无法确认文件是否写入磁盘，所以改过稿子后关窗仍可能提醒。
- 批注另存为 JSON，含尚在显示的原文片段、建议和位置。需要保密的稿件也要保管好批注。程序只导出批注，不能从 JSON 恢复稿子。
- 每稿上限 60,000 个 UTF-16 单位。自定义留意词最多 24 个，每个最多 60 个单位，按原样区分大小写。密集标注时，列表显示当前位置附近的 60 条，纸面显示附近 400 条，箭头可继续翻，导出包含所有未略过项。

## English

Open `index.html` directly in a modern browser. Choose **EN**, then **Example** for a different draft. No build step or network connection. The rules look for repeated words, vague claims, slow openings and consecutive sentences with the same opening. Read the suggestion before accepting it. Nothing runs on a server.

Drop one UTF-8 text or Markdown file, or paste into a new draft. The arrow buttons move through notes. **Edit** selects a span. **Keep** dismisses that occurrence. Under reading options, enter one literal watch term per line and click Apply. Markdown protection is a small set of heuristics, so inspect quotations and nested markup yourself.

Save a copy before closing. Files use LF and omit a leading BOM. The last 45 edits stay in this tab only. A download request cannot confirm a successful save, so closing an edited draft may still prompt you. Notes JSON contains marked phrases. Its start and end offsets are zero-based UTF-16 positions with the end excluded. Line and column numbers start at one. A null edit asks for a human decision, an empty string suggests deletion.

Run `node --test` with Node 20 or later for the rule and offset checks. A draft fits up to 60,000 UTF-16 units. The watch list allows 24 case-sensitive terms of 60 units each. The list and paper show a window of 60 and 400 notes respectively. All open notes go into the JSON download.

[MIT](LICENSE) · #deClaude
