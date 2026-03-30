module.exports = function (api) {
  api.cache(true)
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          alias: {
            '@cultiva/types': '../../packages/types/src/index.ts',
          },
        },
      ],
    ],
  }
}
