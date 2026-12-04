// Six editorial glass studies; copy preserved verbatim from the approved V08 bridge (ES/EN).
const copy = {es: [["El negocio primero.","La estructura responde a la oferta, al público y a la acción que necesita realizar el visitante."],["Una dirección visual propia.","Adaptamos el diseño a la identidad y al contenido del proyecto, no aplicamos una misma plantilla a todos."],["Interacción con sentido.","El movimiento apoya la narrativa y no sustituye información importante ni una navegación clara."],["Un camino claro hacia la siguiente acción.","Tu web debe explicar lo que haces, reflejar la calidad de tu trabajo y ayudar a las personas adecuadas a dar el siguiente paso."],["Un diseño revisado en distintos dispositivos.","Consideramos el comportamiento responsive, legibilidad, accesibilidad y funcionamiento antes del lanzamiento."],["Un alcance definido para tu proyecto.","La propuesta define páginas, entregables, integraciones, rondas de revisión, lanzamiento y precio antes de comenzar."]], en: [["Business first.","The structure follows the offer, audience and action the visitor needs to take."],["A distinct visual direction.","Design is adapted to the identity and content of the project, not applied as an identical template."],["Purposeful interaction.","Motion supports the narrative and does not replace important information or clear navigation."],["A clear path to the next action.","Your website should explain what you do, reflect the quality of your work and help the right people take the next step."],["A design reviewed across devices.","We consider responsive behavior, legibility, accessibility and functionality before launch."],["A scope defined for your project.","The proposal defines pages, deliverables, integrations, review rounds, launch and price before work begins."]]}
const language = document.documentElement.lang === 'es' ? 'es' : 'en'
const pieces = [
  {
    "name": "business-first",
    "position": {
      "x": -0.9,
      "y": 0
    },
    "backgroundColor": "#090812",
    "blob1Color": "#5478ef",
    "blob2Color": "#153b9d"
  },
  {
    "name": "visual-direction",
    "position": {
      "x": 0.8,
      "y": 0
    },
    "backgroundColor": "#0d0d1b",
    "blob1Color": "#153b9d",
    "blob2Color": "#7436f5"
  },
  {
    "name": "purposeful-interaction",
    "position": {
      "x": -0.7,
      "y": 0
    },
    "backgroundColor": "#090812",
    "blob1Color": "#7436f5",
    "blob2Color": "#3c1c7a"
  },
  {
    "name": "next-action",
    "position": {
      "x": 1,
      "y": 0
    },
    "backgroundColor": "#0d0d1b",
    "blob1Color": "#5478ef",
    "blob2Color": "#7436f5"
  },
  {
    "name": "responsive-design",
    "position": {
      "x": -0.7,
      "y": 0
    },
    "backgroundColor": "#090812",
    "blob1Color": "#7436f5",
    "blob2Color": "#b967ef"
  },
  {
    "name": "defined-scope",
    "position": {
      "x": 0.8,
      "y": 0
    },
    "backgroundColor": "#0d0d1b",
    "blob1Color": "#153b9d",
    "blob2Color": "#7436f5"
  }
]
const galleryPlaneData = pieces.map(({name,...piece}, index)=>({
  ...piece,
  fallbackColor: '#222337',
  accentColor: '#b967ef',
  textureSrc: new URL('../../assets-v6/'+name+'.svg', import.meta.url).href,
  label: {word: copy[language][index][0], description: copy[language][index][1], color: '#f5f5fa'}
}))
export { galleryPlaneData }
