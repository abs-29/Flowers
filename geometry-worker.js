'use strict';
importScripts('./geometry.js?v=10');
self.onmessage = ({ data: { id, chapter } }) => {
  try {
    const vertices = BotanicalGeometry.build(chapter);
    self.postMessage({ id, vertices }, [vertices.buffer]);
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
};
