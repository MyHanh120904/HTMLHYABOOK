/* Cho phép xuất bản web của app vào thư mục con (VD: /HTMLHYABOOK/app trên GitHub Pages)
   bằng biến môi trường EXPO_BASE_URL. Để trống khi chạy bình thường. */
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...(config.experiments || {}), baseUrl: process.env.EXPO_BASE_URL || "" }
});
