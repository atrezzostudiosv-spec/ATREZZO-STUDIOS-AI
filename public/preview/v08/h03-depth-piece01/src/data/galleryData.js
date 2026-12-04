const BUSINESS = new URL('../../assets/business-first.svg', import.meta.url).href
const firstLabel = document.documentElement.lang === 'es' ? {"word":"El negocio primero.","description":"La estructura responde a la oferta, al público y a la acción que necesita realizar el visitante."} : {"word":"Business first.","description":"The structure follows the offer, audience and action the visitor needs to take."}
import FLOWER02 from '@/assets/flower-02.webp'
import FLOWER03 from '@/assets/flower-03.webp'
import FLOWER04 from '@/assets/flower-04.webp'
import FLOWER05 from '@/assets/flower-05.webp'

const galleryPlaneData = [
  {
    fallbackColor: '#222337',
    accentColor: '#b967ef',
    textureSrc: BUSINESS,
    position: { x: -0.9, y: 0 },
    backgroundColor: '#090812',
    blob1Color: '#5478ef',
    blob2Color: '#153b9d',
    label: {
      ...firstLabel,
      color: '#f5f5fa',
    },
  },
  {
    fallbackColor: '#80455a',
    accentColor: '#80455a',
    textureSrc: FLOWER02,
    position: { x: 0.8, y: 0 },
    backgroundColor: '#0d0d1b',
    blob1Color: '#153b9d',
    blob2Color: '#7436f5',
    label: {
      word: 'violet',
      pms: 'PMS 4985 C',
      color: '#f5f5fa',
    },
  },
  {
    fallbackColor: '#fa7b71',
    accentColor: '#fa7b71',
    textureSrc: FLOWER03,
    position: { x: -0.7, y: 0 },
    backgroundColor: '#090812',
    blob1Color: '#7436f5',
    blob2Color: '#3c1c7a',
    label: {
      word: 'afterglow',
      pms: 'PMS 170 C',
      color: '#f5f5fa',
    },
  },
  {
    fallbackColor: '#3c72c6',
    accentColor: '#3c72c6',
    textureSrc: FLOWER04,
    position: { x: 1, y: 0 },
    backgroundColor: '#0d0d1b',
    blob1Color: '#5478ef',
    blob2Color: '#7436f5',
    label: {
      word: 'cobalt',
      pms: 'PMS 660 C',
      color: '#f5f5fa',
    },
  },
  {
    fallbackColor: '#fdd895',
    accentColor: '#fdd895',
    textureSrc: FLOWER05,
    position: { x: -0.7, y: 0 },
    backgroundColor: '#090812',
    blob1Color: '#7436f5',
    blob2Color: '#b967ef',
    label: {
      word: 'meadow',
      pms: 'PMS 7507 C',
      color: '#f5f5fa',
    },
  },
]

export { galleryPlaneData }
