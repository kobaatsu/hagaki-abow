/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, unknown>
  export default component
}

declare module '*.yml' {
  const data: unknown
  export default data
}

declare module '*.yaml' {
  const data: unknown
  export default data
}
