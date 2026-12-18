// app.json 설정에 웹 배포 경로를 더합니다 (GitHub Pages는 /musicpedia/ 아래에서 열림)
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...(config.experiments ?? {}), baseUrl: process.env.EXPO_BASE_URL || '' },
});
