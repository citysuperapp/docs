// Docsify replaces the article on each route. Only load Mermaid on pages that use it.
function renderDiagrams(hook) {
  let library
  let nextId = 0

  hook.doneEach(async () => {
    const blocks = document.querySelectorAll('.markdown-section pre[data-lang="mermaid"]')
    if (!blocks.length) return

    library ??= import('https://cdn.jsdelivr.net/npm/mermaid@11.17.2/dist/mermaid.esm.min.mjs')
      .then(({ default: mermaid }) => {
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          suppressErrorRendering: true,
          theme: 'base',
          themeVariables: {
            fontFamily: 'system-ui, sans-serif',
            actorBkg: '#f4f0fa', actorBorder: '#9974cd', actorTextColor: '#211e35',
            signalColor: '#7035bd', signalTextColor: '#353148', actorLineColor: '#cfc3df',
            labelBoxBkgColor: '#f4f0fa', labelBoxBorderColor: '#9974cd',
            loopTextColor: '#582698', labelTextColor: '#582698'
          },
          sequence: {
            width: 118, height: 42, actorMargin: 25, messageMargin: 26,
            messageFontSize: 14, actorFontSize: 14, mirrorActors: false,
            useMaxWidth: false
          }
        })
        return mermaid
      }).catch(error => {
        library = undefined
        throw error
      })

    for (const block of blocks) {
      try {
        const mermaid = await library
        if (!block.isConnected) return
        const { svg } = await mermaid.render('crx-diagram-' + nextId++, block.textContent)
        const figure = document.createElement('figure')
        figure.className = 'sequence'
        const expand = document.createElement('button')
        expand.type = 'button'
        expand.textContent = 'Expand diagram'
        const dialog = document.createElement('dialog')
        const close = document.createElement('button')
        close.type = 'button'
        close.textContent = 'Close'
        const canvas = document.createElement('div')
        canvas.innerHTML = svg
        dialog.setAttribute('aria-label', canvas.querySelector('title')?.textContent || 'Diagram')
        dialog.append(close)
        figure.append(expand, canvas, dialog)
        expand.onclick = () => {
          dialog.append(canvas)
          dialog.showModal()
        }
        close.onclick = () => dialog.close()
        dialog.onclose = () => expand.after(canvas)
        block.replaceWith(figure)
      } catch (error) {
        // Leave the original, readable Markdown code block in place on failure.
        console.warn('Could not display the diagram', error)
      }
    }
  })
}
