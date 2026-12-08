const path = require('node:path');

module.exports = function (config) {
  config.set({
    frameworks: ['jasmine'],
    plugins: [require('karma-jasmine'), require('karma-chrome-launcher'), require('karma-coverage')],
    browsers: ['ChromeHeadless'],
    reporters: ['progress', 'coverage'],
    singleRun: true,
    coverageReporter: {
      dir: path.join(__dirname, 'coverage/foro-web'),
      subdir: '.',
      reporters: [{type:'html'}, {type:'lcovonly'}, {type:'text-summary'}, {type:'json-summary'}],
      check: {global: {statements:80, branches:80, functions:80, lines:80}},
    },
  });
};
