// Small ZIP writer for uncompressed files. The photos are already JPEGs.
// Entry names and sizes are controlled by the editor (no ZIP64 or directories needed).
(() => {
  'use strict';
  const crcTable = Uint32Array.from({length:256}, (_, n) => {
    for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
    return n;
  });
  function checksum(bytes) {
    let value = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) value = (value >>> 8) ^ crcTable[(value ^ bytes[i]) & 255];
    return (value ^ 0xffffffff) >>> 0;
  }
  function header(length) {
    const bytes = new Uint8Array(length);
    const view = new DataView(bytes.buffer);
    return {bytes, u16:(at, value) => view.setUint16(at, value, true), u32:(at, value) => view.setUint32(at, value, true)};
  }
  window.makeWeddingZip = async files => {
    const contents = [], index = [], encoder = new TextEncoder();
    const now = new Date();
    const date = (now.getFullYear()-1980) << 9 | (now.getMonth()+1) << 5 | now.getDate();
    const time = now.getHours() << 11 | now.getMinutes() << 5 | (now.getSeconds() >> 1);
    let offset = 0, indexSize = 0;
    for (const [path, blob] of files) {
      const name = encoder.encode(path);
      const crc = checksum(new Uint8Array(await blob.arrayBuffer()));
      const entry = header(30);
      entry.u32(0, 0x04034b50);
      entry.u16(4, 20);
      entry.u16(6, 0x0800);
      entry.u16(10, time);
      entry.u16(12, date);
      entry.u32(14, crc);
      entry.u32(18, blob.size);
      entry.u32(22, blob.size);
      entry.u16(26, name.length);
      contents.push(entry.bytes, name, blob);
      const record = header(46);
      record.u32(0, 0x02014b50);
      record.u16(4, 20);
      record.bytes.set(entry.bytes.subarray(4), 6);
      record.u32(42, offset);
      index.push(record.bytes, name);
      offset += 30 + name.length + blob.size;
      indexSize += 46 + name.length;
    }
    const end = header(22);
    end.u32(0, 0x06054b50);
    end.u16(8, files.length);
    end.u16(10, files.length);
    end.u32(12, indexSize);
    end.u32(16, offset);
    return new Blob([...contents, ...index, end.bytes], {type:'application/zip'});
  };
})();
