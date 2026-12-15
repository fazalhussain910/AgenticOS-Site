// Output lines follow the OS's own command script. Nothing here is a measured number.
const SCRIPT = {
  help: ['hybra help', [['hi', 'hybra — Hybra OS command'], ['', 'hybra update           Update the whole system'], ['', 'hybra rollback         Go back to the previous version'], ['', 'hybra ram              Show which apps use the most RAM'], ['', 'hybra game             Performance mode, then Steam'], ['', 'hybra run <file.exe>   Run a Windows program']]],
  mode: ['hybra mode performance', [['hi', 'Mode set to: performance (back to automatic: hybra mode auto)']]],
  game: ['hybra game', [['hi', 'Mode set to: performance'], ['hi', 'Opening Steam…'], ['lo', 'Back to normal later with: hybra mode auto']]],
  run: ['hybra run setup.exe', [['lo', '(setup.exe opens in Bottles)']]],
  dev: ['hybra dev setup', [['', 'Installing Claude Code (official installer, into your home folder)…'], ['', '✓ git   ✓ gh   ✓ node   ✓ code   ✓ claude'], ['hi', 'Ready. Open a project folder in the terminal and type: claude']]],
  ram: ['hybra ram', [['', 'Top 10 apps by RAM'], ['lo', '(your own apps, the biggest first)']]],
  update: ['hybra update', [['hi', 'Done. Restart when you’re ready to use the new version.']]],
  rollback: ['hybra rollback', [['hi', 'Restart to go back to the previous version.']]],
}
const ORDER = Object.keys(SCRIPT)
const MAX_LINES = 13

export function initTerminal({ reduced }) {
  const out = document.querySelector('.console__out')
  const buttons = [...document.querySelectorAll('[data-cmd]')]
  let run = 0 // a new run cancels the one before it
  let visible = false
  let still = false
  let next = 0

  const line = (cls, text = '') => {
    const p = document.createElement('p')
    p.className = cls
    p.textContent = text
    out.append(p)
    while (out.children.length > MAX_LINES) out.firstChild.remove()
    return p
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))

  async function play(id, instant) {
    const me = ++run
    const [cmd, lines] = SCRIPT[id]
    next = (ORDER.indexOf(id) + 1) % ORDER.length
    buttons.forEach((b) => b.classList.toggle('on', b.dataset.cmd === id))
    out.querySelectorAll('.cur').forEach((c) => c.classList.remove('cur'))
    if (id === 'help') out.replaceChildren()
    const p = line('in cur')
    if (instant) p.textContent = cmd
    else
      for (let i = 1; i <= cmd.length; i++) {
        p.textContent = cmd.slice(0, i)
        await wait(38 + Math.random() * 50)
        if (me !== run) return (p.textContent = cmd)
      }
    if (!instant) await wait(280)
    if (me !== run) return
    p.classList.remove('cur')
    for (const [cls, text] of lines) {
      line(cls, text)
      if (!instant) await wait(130)
      if (me !== run) return
    }
    line('in cur')
    if (instant) return
    await wait(2300)
    if (me === run && visible && !still) {
      out.lastChild.remove()
      play(ORDER[next])
    }
  }

  const begin = (id, instant) => {
    const last = out.lastElementChild
    if (last?.classList.contains('cur') && !last.textContent) last.remove()
    play(id, instant)
  }
  buttons.forEach((b) => b.addEventListener('click', () => begin(b.dataset.cmd, reduced)))
  if (reduced) return

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible && !still) begin(ORDER[next])
    else if (!visible) run++
  }, { threshold: 0.35 }).observe(document.querySelector('.console'))
  addEventListener('still', (e) => {
    still = e.detail
    if (!still && visible) begin(ORDER[next])
  })
}
