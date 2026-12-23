import { onScopeDispose, reactive } from 'vue'
import { useScenarioStore } from '@/stores/scenarioStore'
import type {
  RegionViewMode,
  ScenarioActionDef,
  ScenarioRegionDef,
  ScenarioStateDef,
} from '@/types/scenario'

type InferRegionValues<R extends readonly ScenarioRegionDef[] | undefined> =
  R extends readonly ScenarioRegionDef[]
    ? { [Item in R[number] as Item['key']]: RegionViewMode }
    : Record<string, never>

type InferStateValues<S extends readonly ScenarioStateDef[] | undefined> =
  S extends readonly ScenarioStateDef[]
    ? { [Item in S[number] as Item['key']]: Item['options'][number]['value'] }
    : Record<string, never>

export interface UsePageScenariosOptions<
  R extends readonly ScenarioRegionDef[] | undefined = undefined,
  S extends readonly ScenarioStateDef[] | undefined = undefined,
> {
  regions?: R
  states?: S
  actions?: readonly ScenarioActionDef[]
}

export interface PageScenariosHandle<
  R extends readonly ScenarioRegionDef[] | undefined,
  S extends readonly ScenarioStateDef[] | undefined,
> {
  regions: InferRegionValues<R>
  states: InferStateValues<S>
}

/**
 * 在原型页面内声明多区域数据状态（置空/加载/异常）、可选页面状态，以及按触发入口分组的一键直达演示动作。
 * 离开页面（effectScope 销毁）时自动注销，不残留状态。
 */
export function usePageScenarios<
  R extends readonly ScenarioRegionDef[] | undefined = undefined,
  S extends readonly ScenarioStateDef[] | undefined = undefined,
>(config: UsePageScenariosOptions<R, S>): PageScenariosHandle<R, S> {
  const store = useScenarioStore()
  const token = store.register(config)

  const regionObj: Record<string, RegionViewMode> = {}
  for (const region of config.regions ?? []) {
    Object.defineProperty(regionObj, region.key, {
      enumerable: true,
      configurable: true,
      get() {
        return store.regionValues[region.key] ?? region.defaultMode ?? 'normal'
      },
      set(val: RegionViewMode) {
        store.setRegionMode(region.key, val)
      },
    })
  }

  const stateObj: Record<string, string> = {}
  for (const state of config.states ?? []) {
    Object.defineProperty(stateObj, state.key, {
      enumerable: true,
      configurable: true,
      get() {
        return store.values[state.key] ?? state.defaultValue
      },
      set(val: string) {
        store.setValue(state.key, val)
      },
    })
  }

  onScopeDispose(() => {
    store.unregister(token)
  })

  return {
    regions: reactive(regionObj) as InferRegionValues<R>,
    states: reactive(stateObj) as InferStateValues<S>,
  }
}
