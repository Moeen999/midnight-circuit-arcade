const { withGradleProperties } = require('expo/config-plugins');

/** Keep Android release builds under EAS free-tier memory limits. */
function withGradleMemory(config) {
  return withGradleProperties(config, (cfg) => {
    const props = [
      {
        type: 'property',
        key: 'org.gradle.jvmargs',
        value: '-Xmx2048m -XX:MaxMetaspaceSize=512m -XX:+HeapDumpOnOutOfMemoryError -Dfile.encoding=UTF-8',
      },
      { type: 'property', key: 'org.gradle.daemon', value: 'false' },
      { type: 'property', key: 'org.gradle.parallel', value: 'false' },
      { type: 'property', key: 'org.gradle.workers.max', value: '2' },
      { type: 'property', key: 'kotlin.compiler.execution.strategy', value: 'in-process' },
    ];

    for (const prop of props) {
      cfg.modResults = cfg.modResults.filter(
        (item) => !(item.type === 'property' && item.key === prop.key)
      );
      cfg.modResults.push(prop);
    }

    return cfg;
  });
}

module.exports = withGradleMemory;
