const requiredEnvironmentValue = (name: keyof ImportMetaEnv): string => {
  const value = import.meta.env[name]
  if (!value) {
    throw new Error(`缺少环境变量：${name}`)
  }
  return value
}

export const appConfig = {
  name: '笑笑和菜卷的恋爱档案馆',
  englishName: 'Love Archive',
  version: '0.52',
  supabaseUrl: requiredEnvironmentValue('VITE_SUPABASE_URL'),
  supabaseAnonKey: requiredEnvironmentValue('VITE_SUPABASE_ANON_KEY'),
  relationshipStartDate: requiredEnvironmentValue('VITE_RELATIONSHIP_START_DATE'),
  timezone: import.meta.env.VITE_APP_TIMEZONE || 'Asia/Shanghai',
  signedUrlTtlSeconds: 900,
} as const
