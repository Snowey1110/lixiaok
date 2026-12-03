# Avatar commands

Use [Lixiao - AI](https://chat.lixiaok.com/) to try these. These are examples of supported English and Chinese inputs, not an exhaustive list of spellings.

| Action | Examples | What happens |
| --- | --- | --- |
| Follow | `Follow my cursor`, `跟着我的光标` | The avatar runs toward the pointer and slows down near it. On a phone, drag inside the avatar area. |
| Backflip | `Do a backflip`, `后空翻` | The avatar does one backflip. |
| Start tag | `Let's play tag`, `Let’s play tag`, `玩追逐游戏` | You are it first. Catch the avatar to swap roles. |
| Verbally tag the avatar | `Tag, you're it`, `Tag, you’re it`, `tag, your it` | The avatar becomes it. If its three-second head start is active, the tag is too early, the bubble appears, and the count starts over. |
| Stop | `Stop following`, `Stop playing tag`, `停止跟着我的光标` | The avatar returns to the middle. The on-screen Stop button and Escape also work. |

Ordinary chat, quoted phrases, and negated requests do not start an animation. Movement respects Reduce Motion. Pointer and touch positions stay on the visitor’s device.

For maintainers: the executable command matcher and MCP tool schema live in the VPS chat service. This page documents tested examples; it is not the model's prompt or the implementation.
