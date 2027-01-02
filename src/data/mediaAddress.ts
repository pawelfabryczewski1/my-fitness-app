/**
 * Where the shipped exercise pictures and videos are (D157): the public address of the Cloudflare R2 bucket,
 * ending in "/", or empty for this site's own exercise-media/ folder, which is empty since D183. It is public, so it can be in the code;
 * the keys for uploading are not (README, "Exercise media"). VITE_MEDIA_ADDRESS replaces it for a test.
 */
export const MEDIA_ADDRESS: string = 'https://pub-86a85eda8de74431af4ff9b3f3ae6d2f.r2.dev/';
