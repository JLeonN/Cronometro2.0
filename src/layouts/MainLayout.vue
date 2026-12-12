<template>
  <q-layout view="hHh lpR fFf">
    <q-header class="header-personalizado">
      <q-toolbar class="toolbar-con-padding">
        <q-btn dense flat round icon="menu" @click="alternarDrawerIzquierdo" />

        <q-toolbar-title class="titulo-centrado">
          <q-avatar size="32px">
            <img src="/icons/Cronometro2.0-512x512.png" alt="Cronómetro" />
          </q-avatar>
          {{ $t('layout.appName') }}
        </q-toolbar-title>
      </q-toolbar>
    </q-header>

    <q-drawer
      v-model="drawerIzquierdoAbierto"
      side="left"
      behavior="mobile"
      elevated
      class="drawer-personalizado"
    >
      <q-list class="q-pa-md">
        <!-- Encabezado del drawer -->
        <q-item-label header class="text-weight-bold">
          {{ $t('configuracion.titulo') }}
        </q-item-label>

        <q-separator />

        <q-item v-if="hayActualizacionDisponible" clickable @click="mostrarModalActualizacion = true">
          <q-item-section avatar>
            <q-icon name="system_update" color="primary" />
          </q-item-section>

          <q-item-section>
            <q-item-label>{{ $t('actualizacion.indicador') }}</q-item-label>
            <q-item-label caption>
              {{ $t('actualizacion.versionDisponible') }} {{ versionDisponible }}
            </q-item-label>
          </q-item-section>
        </q-item>

        <q-separator v-if="hayActualizacionDisponible" />

        <q-item clickable @click="irAListasGuardadas">
          <q-item-section avatar>
            <q-icon name="list_alt" class="icono-listas-drawer" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ $t('listas.menu') }}</q-item-label>
          </q-item-section>
        </q-item>

        <q-separator />

        <!-- Sección de idioma -->
        <q-item>
          <q-item-section avatar>
            <q-icon class="ti ti-language icono-idioma-drawer" />
          </q-item-section>

          <q-item-section>
            <q-item-label>{{ $t('configuracion.idioma.titulo') }}</q-item-label>
            <q-item-label caption>{{ $t('configuracion.idioma.descripcion') }}</q-item-label>
          </q-item-section>
        </q-item>

        <!-- Selector de idioma -->
        <q-item>
          <q-item-section>
            <SelectorIdioma />
          </q-item-section>
        </q-item>
        <q-separator />
        <q-expansion-item icon="shield" :label="$t('configuracion.menuPrivacidad')" :content-inset-level="0.4">
          <q-item v-if="esAndroid && opcionesPrivacidadRequeridas" clickable @click="abrirOpcionesPrivacidad">
            <q-item-section avatar>
              <q-icon name="privacy_tip" />
            </q-item-section>
            <q-item-section>{{ $t('configuracion.privacidad') }}</q-item-section>
          </q-item>
          <q-item clickable tag="a" target="_blank" rel="noopener noreferrer" :href="urlPoliticaPrivacidad">
            <q-item-section avatar>
              <q-icon name="policy" />
            </q-item-section>
            <q-item-section>{{ $t('configuracion.politicaPrivacidad') }}</q-item-section>
          </q-item>
        </q-expansion-item>
      </q-list>
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>

    <q-dialog v-model="mostrarModalActualizacion">
      <q-card class="modal-actualizacion">
        <q-card-section class="modal-actualizacion-encabezado">
          <div class="text-h6">{{ $t('actualizacion.titulo') }}</div>
        </q-card-section>

        <q-card-section class="q-pt-none">
          <div class="versiones-actualizacion">
            <div>
              <span class="texto-version">{{ $t('actualizacion.versionInstalada') }}</span>
              <strong>{{ versionInstalada }}</strong>
            </div>
            <div>
              <span class="texto-version">{{ $t('actualizacion.versionDisponible') }}</span>
              <strong>{{ versionDisponible }}</strong>
            </div>
          </div>

          <q-banner dense class="aviso-actualizacion">
            {{ $t('actualizacion.avisoPlayStore') }}
          </q-banner>

          <!-- Notas de parche: cargar desde version.json como grupos con apartado y novedades. -->
          <!-- La IA debe agrupar las novedades con subtítulos según los apartados afectados de la app. -->
          <!-- Si una mejora es compartida, nombrar todos los apartados afectados antes de describirla. -->
          <!-- Usar texto corto y claro; Leo decide qué líneas conservar antes de publicar. -->
          <div v-if="cambiosActualizacion.length" class="novedades-actualizacion">
            <div class="text-subtitle2">{{ $t('actualizacion.novedades') }}</div>
            <div
              v-for="grupoCambio in cambiosActualizacion"
              :key="`${grupoCambio.apartado}-${grupoCambio.novedades.join('|')}`"
              class="grupo-novedades"
            >
              <div v-if="grupoCambio.apartado" class="apartado-novedades">
                {{ grupoCambio.apartado }}
              </div>
              <ul class="lista-novedades">
                <li v-for="novedad in grupoCambio.novedades" :key="novedad">
                  {{ novedad }}
                </li>
              </ul>
            </div>
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn flat color="primary" :label="$t('actualizacion.cancelar')" v-close-popup />
          <q-btn color="primary" :label="$t('actualizacion.actualizar')" @click="irAPlayStore" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Banner de AdMob -->
    <AdMobBanner ref="bannerPublicidad" />
  </q-layout>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { Capacitor } from '@capacitor/core'
import { useRouter } from 'vue-router'
import { useIdiomaStore } from 'src/stores/storeIdioma'
import SelectorIdioma from 'src/components/Idiomas/SelectorIdioma.vue'
import AdMobBanner from 'src/AdMob/AdMobBanner.vue'
import adMobRewardedInterstitialService from 'src/AdMob/AdMobRewardedInterstitial'
import { mostrarOpcionesPrivacidad, opcionesPrivacidadRequeridas } from 'src/AdMob/ServicioConsentimiento'
import {
  abrirActualizacionEnTienda,
  obtenerEstadoActualizacion,
} from 'src/components/Actualizacion/ServicioActualizacionApp'

const router = useRouter()
const esAndroid = Capacitor.getPlatform() === 'android'
const urlPoliticaPrivacidad = 'https://jleonn.github.io/Cronometro2.0/public/PoliticaPrivacidad.html'
const bannerPublicidad = ref(null)
const idiomaStore = useIdiomaStore()
const drawerIzquierdoAbierto = ref(false)
const hayActualizacionDisponible = ref(false)
const mostrarModalActualizacion = ref(false)
const versionDisponible = ref('')
const versionInstalada = ref('')
const urlPlayStoreActualizacion = ref('')
const cambiosActualizacion = ref([])

function alternarDrawerIzquierdo() {
  drawerIzquierdoAbierto.value = !drawerIzquierdoAbierto.value
}

function irAListasGuardadas() {
  drawerIzquierdoAbierto.value = false
  router.push('/listas')
}

async function abrirOpcionesPrivacidad() {
  drawerIzquierdoAbierto.value = false
  adMobRewardedInterstitialService.invalidarAnuncio()
  await mostrarOpcionesPrivacidad()
  await bannerPublicidad.value?.actualizarBanner()
}

async function verificarActualizacion() {
  const estadoActualizacion = await obtenerEstadoActualizacion(idiomaStore.idiomaActual)

  hayActualizacionDisponible.value = estadoActualizacion.hayActualizacion
  mostrarModalActualizacion.value = estadoActualizacion.hayActualizacion
  versionDisponible.value = estadoActualizacion.versionDisponible
  versionInstalada.value = estadoActualizacion.versionInstalada
  urlPlayStoreActualizacion.value = estadoActualizacion.urlPlayStore
  cambiosActualizacion.value = estadoActualizacion.cambios
}

function irAPlayStore() {
  abrirActualizacionEnTienda(urlPlayStoreActualizacion.value)
}

onMounted(() => {
  verificarActualizacion()
})

watch(
  () => idiomaStore.idiomaActual,
  () => {
    verificarActualizacion()
  },
)

</script>

<style scoped>
.header-personalizado {
  background: var(--color-azul-oscuro);
  padding-top: var(--safe-area-superior);
}
.toolbar-con-padding {
  min-height: var(--alto-header-visual);
  height: var(--alto-header-visual);
  padding: 0 12px;
  align-items: center;
}
.titulo-centrado {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-texto-blanco);
  font-weight: 600;
  position: relative;
  min-height: var(--alto-header-visual);
}
.titulo-centrado .q-avatar {
  position: absolute;
  left: 0;
  border-radius: 8px;
  overflow: hidden;
}
.modal-actualizacion {
  width: min(92vw, 420px);
}
.modal-actualizacion-encabezado {
  color: var(--color-texto-principal);
}
.versiones-actualizacion {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 12px;
}
.texto-version {
  display: block;
  color: var(--color-texto-secundario);
  font-size: 12px;
}
.aviso-actualizacion {
  background: var(--color-info-claro);
  color: var(--color-texto-principal);
  border-radius: 8px;
  margin-bottom: 14px;
}
.novedades-actualizacion {
  color: var(--color-texto-principal);
}
.grupo-novedades {
  margin-top: 10px;
}
.apartado-novedades {
  color: var(--color-azul-oscuro);
  font-weight: 600;
  margin-bottom: 4px;
}
.lista-novedades {
  margin: 0;
  padding-left: 18px;
  color: var(--color-texto-secundario);
}
</style>
<style>
.drawer-personalizado {
  background: var(--fondo-cronometro-drawer) !important;
  color: var(--color-texto-blanco);
  padding: calc(var(--safe-area-superior) + 12px) 20px calc(var(--safe-area-inferior) + 20px);
}
.drawer-personalizado .q-item-label,
.drawer-personalizado .q-item__label {
  color: var(--color-texto-blanco);
}
.drawer-personalizado .q-item__label--caption {
  color: var(--color-texto-blanco);
  opacity: 0.78;
}
.drawer-personalizado .q-separator {
  background: rgba(255, 255, 255, 0.18);
}
.drawer-personalizado .q-expansion-item__toggle-icon {
  color: var(--color-texto-blanco);
}
.drawer-personalizado .icono-idioma-drawer {
  color: var(--color-azul-claro);
  font-size: 26px;
}
.drawer-personalizado .icono-listas-drawer {
  color: var(--color-azul-claro);
  font-size: 26px;
}
</style>
