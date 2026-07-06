module.exports = {
  apps: [
    {
      name: 'polaris-zkteco-bridge',
      script: 'bridge.js',
      cwd: __dirname,
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};
