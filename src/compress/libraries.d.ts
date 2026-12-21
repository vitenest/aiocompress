declare module 'upng-js' {
  const UPNG: {
    quantize(frames: ArrayBuffer[], colours: number, roundAlpha?: boolean): { plte: { est: { rgba: number } }[] };
  };
  export default UPNG;
}

declare module '7z-wasm/7zz.es6.js' {
  import factory from '7z-wasm';
  export default factory;
}
