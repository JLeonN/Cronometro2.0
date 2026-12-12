import { ref } from 'vue'
import { AdMob } from '@capacitor-community/admob'
import { ES_PRODUCCION } from '../components/Configuracion/ConfiguracionPublicidad'

export const opcionesPrivacidadRequeridas = ref(false)
let puedeSolicitarAnuncios = false
let inicioPendiente = null

function actualizarConsentimiento(informacion) {
  puedeSolicitarAnuncios = informacion.canRequestAds === true
  opcionesPrivacidadRequeridas.value =
    informacion.privacyOptionsRequirementStatus === 'REQUIRED'
}

export function iniciarPublicidad() {
  if (!inicioPendiente) {
    inicioPendiente = (async () => {
      try {
        const informacion = await AdMob.requestConsentInfo()
        actualizarConsentimiento(informacion)
        if (informacion.isConsentFormAvailable) {
          actualizarConsentimiento(await AdMob.showConsentForm())
        }
        if (puedeSolicitarAnuncios) {
          await AdMob.initialize({
            requestTrackingAuthorization: true,
            testingDevices: ES_PRODUCCION ? [] : ['YOUR_DEVICE_ID'],
            initializeForTesting: !ES_PRODUCCION,
          })
        }
      } catch (error) {
        puedeSolicitarAnuncios = false
        console.error('No se pudo comprobar el consentimiento publicitario:', error)
      }
      return puedeSolicitarAnuncios
    })()
  }
  return inicioPendiente.then(() => puedeSolicitarAnuncios)
}

export async function mostrarOpcionesPrivacidad() {
  try {
    await AdMob.showPrivacyOptionsForm()
    actualizarConsentimiento(await AdMob.requestConsentInfo())
    inicioPendiente = null
    return true
  } catch (error) {
    puedeSolicitarAnuncios = false
    inicioPendiente = null
    console.error('No se pudieron abrir las opciones de privacidad:', error)
    return false
  }
}
