import { createPinia as piniaCreate } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { asyncPinia, createStore} from './utils'
export { asyncPinia, createStore }

/** 创建pinia实例 */
export const createPinia = () => {
    const pinia = piniaCreate()
    pinia.use(piniaPluginPersistedstate)
    pinia.use(asyncPinia)
    return pinia
}
