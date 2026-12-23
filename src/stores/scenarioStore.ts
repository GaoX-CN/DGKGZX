import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type {
  PageScenarioConfig,
  RegionViewMode,
  ScenarioActionDef,
  ScenarioRegionDef,
  ScenarioStateDef,
} from '@/types/scenario'

export const DEFAULT_REGION_MODES: readonly RegionViewMode[] = ['normal', 'empty', 'loading']

export const useScenarioStore = defineStore('scenario', () => {
  const regions = ref<ScenarioRegionDef[]>([])
  const regionValues = ref<Record<string, RegionViewMode>>({})
  const states = ref<ScenarioStateDef[]>([])
  const values = ref<Record<string, string>>({})
  const actions = ref<ScenarioActionDef[]>([])

  let nextToken = 1
  let activeToken = 0

  const hasScenarios = computed(
    () => regions.value.length > 0 || states.value.length > 0 || actions.value.length > 0,
  )

  const totalCount = computed(
    () => regions.value.length + states.value.length + actions.value.length,
  )

  const activeOverrideCount = computed(() => {
    const regionOverrides = regions.value.filter(
      (r) => (regionValues.value[r.key] ?? r.defaultMode ?? 'normal') !== (r.defaultMode ?? 'normal'),
    ).length
    const stateOverrides = states.value.filter(
      (s) => (values.value[s.key] ?? s.defaultValue) !== s.defaultValue,
    ).length
    return regionOverrides + stateOverrides
  })

  function register(config: PageScenarioConfig): number {
    const token = nextToken++
    activeToken = token

    const nextRegions = config.regions ? [...config.regions] : []
    const nextRegionValues: Record<string, RegionViewMode> = {}
    for (const r of nextRegions) {
      nextRegionValues[r.key] = r.defaultMode ?? 'normal'
    }

    const nextStates = config.states ? [...config.states] : []
    const nextValues: Record<string, string> = {}
    for (const s of nextStates) {
      nextValues[s.key] = s.defaultValue
    }

    regions.value = nextRegions
    regionValues.value = nextRegionValues
    states.value = nextStates
    values.value = nextValues
    actions.value = config.actions ? [...config.actions] : []

    return token
  }

  function unregister(token: number): void {
    if (token !== activeToken) return
    regions.value = []
    regionValues.value = {}
    states.value = []
    values.value = {}
    actions.value = []
  }

  function setRegionMode(key: string, mode: RegionViewMode): void {
    regionValues.value[key] = mode
  }

  function setAllRegionsMode(mode: RegionViewMode): void {
    for (const r of regions.value) {
      const supported = r.modes ?? DEFAULT_REGION_MODES
      if (supported.includes(mode)) {
        regionValues.value[r.key] = mode
      }
    }
  }

  function setValue(key: string, value: string): void {
    values.value[key] = value
  }

  function resetAll(): void {
    for (const r of regions.value) {
      regionValues.value[r.key] = r.defaultMode ?? 'normal'
    }
    for (const s of states.value) {
      values.value[s.key] = s.defaultValue
    }
  }

  return {
    regions,
    regionValues,
    states,
    values,
    actions,
    hasScenarios,
    totalCount,
    activeOverrideCount,
    register,
    unregister,
    setRegionMode,
    setAllRegionsMode,
    setValue,
    resetAll,
  }
})
