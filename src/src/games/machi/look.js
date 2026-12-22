// Extra styles for the game's calmer moments (the thank-you line, the small tray). Everything else is in styles/games/machi.css.
export const LOOK = `
.machi .m-line { position: absolute; z-index: 5; left: 50%; bottom: 30px; transform: translateX(-50%); display: flex; align-items: center; gap: 14px; box-sizing: border-box; min-height: 74px; width: max-content; max-width: min(640px, calc(100% - 24px)); padding: 0 24px 0 12px; border: 0; border-radius: 16px; background: var(--m-paper); color: var(--m-ink); box-shadow: 0 0 0 3px var(--m-ink), 0 20px 44px -16px rgba(0, 0, 0, 0.75); animation: m-line 520ms cubic-bezier(0.2, 1.2, 0.4, 1); overflow: hidden; }
.m-line img { height: 70px; align-self: end; image-rendering: pixelated; }
.m-line p { margin: 0; font: 600 20px/1.25 var(--f-display); text-wrap: balance; text-align: left; }
.machi .m-line b { display: block; font: 700 14px/1 var(--f-display); color: var(--m-red); margin-bottom: 5px; }
.machi .m-line--news { background: #2a2033; color: #ffe2a2; box-shadow: 0 0 0 3px #ffcf4a22, 0 20px 44px -16px rgba(0, 0, 0, 0.75); padding: 0 26px; flex-direction: column; justify-content: center; gap: 9px; }
.m-line--news .m-lan { margin: 0; gap: 5px; } .m-line--news .m-lan i { width: 9px; height: 13px; background: #4d4056; }
.m-line--news .m-lan i.on { background: #ff7a4a; box-shadow: 0 0 8px rgba(255, 150, 70, 0.9); }
.m-line--news .m-lan i.new { animation: m-lit 900ms 500ms both; }
@keyframes m-line { from { opacity: 0; transform: translate(-50%, 22px); } to { opacity: 1; transform: translate(-50%, 0); } }
@keyframes m-lit { 0% { background: #4d4056; box-shadow: none; transform: scale(1); } 45% { background: #fff1c8; box-shadow: 0 0 20px 5px rgba(255, 190, 90, 0.95); transform: scale(1.7); } 100% { background: #ff7a4a; box-shadow: 0 0 8px rgba(255, 150, 70, 0.9); transform: scale(1); } }
/* while somebody is speaking, or the lights are coming on, the tools step aside */
.machi .m-tools, .machi .m-top, .machi .m-actions { transition: opacity 320ms; }
.machi.is-asking .m-tools, .machi.is-show .m-tools { opacity: 0; pointer-events: none; visibility: hidden; }
.machi.is-show .m-top, .machi.is-show .m-actions { opacity: 0; pointer-events: none; }
.machi.is-show .machi__gl { cursor: default; }
.machi .machi__gl { transition: opacity 480ms; } .machi.is-cut .machi__gl { opacity: 0; } .machi.is-cut .m-line { opacity: 0; transition: opacity 300ms; }
/* the piece in hand for a favour: one line, not a shop window */
.m-held { position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); display: flex; align-items: center; gap: 8px; padding: 6px 7px 6px 8px; background: var(--m-glass); border: 1px solid var(--m-line); border-radius: 14px; color: #fff4e0; white-space: nowrap; }
.m-held img { width: 52px; height: 52px; } .m-held b { font: 700 17px/1 var(--f-display); margin-right: 8px; }
.m-held button { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border: 0; border-radius: 9px; background: rgba(255, 236, 200, 0.12); font: 600 15px/1 var(--f-display); }
.m-held button:hover { background: rgba(255, 236, 200, 0.22); } .m-held .m-held__t { background: var(--m-acc); color: var(--m-ink); }
.is-asking .m-toast { bottom: 226px; }
@media (min-width: 721px) and (max-width: 1180px) { .machi .m-brand b { display: none; } .machi .m-top .m-seg button:not(.on) span { display: none; } }
@media (max-width: 720px) {
  .m-line { bottom: 22px; width: calc(100% - 24px); min-height: 84px; } .m-line p { font-size: 18px; }
  .m-held { bottom: 80px; } .m-held b { font-size: 16px; margin-left: 8px; } .m-held img { display: none; }
  .machi .m-say__btns { flex-wrap: nowrap; } .machi .m-say__btns button { white-space: nowrap; } .machi .m-say--fin .m-cta { padding: 0 11px; } .machi .m-say--fin .m-alt { padding: 0 5px; }
}
@media (max-height: 520px) and (min-width: 721px) {
  .m-line { bottom: 12px; min-height: 60px; } .m-line img { height: 56px; } .m-line p { font-size: 17px; }
  .machi .m-say { left: 50%; width: min(600px, calc(100% - 24px)); } .machi.is-asking .m-toast { bottom: 178px; }
  .m-held { bottom: 8px; padding: 4px 5px; } .m-held img { width: 42px; height: 42px; }
}
@media (prefers-reduced-motion: reduce) { .m-line, .m-line--news .m-lan i.new { animation: none; } .machi .m-tools, .machi .m-top, .machi .m-actions { transition: none; } }
`;
