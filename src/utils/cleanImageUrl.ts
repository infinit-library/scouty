// S3バケットのベースURL
const S3_BASE_URL = 'https://scouty-bucket-northeast.s3.ap-northeast-1.amazonaws.com/';

/**
 * プロフィール画像のURLを処理する関数
 * 相対パスをS3の完全なURLに変換し、デバッグログを出力
 */
export const processProfileImageUrl = (profilePicture: string | undefined, debugLabel: string = 'Image'): string | null => {
  // console.log(`=== ${debugLabel} URL処理開始 ===`);
  // console.log(`元のprofilePicture値:`, profilePicture);
  
  if (!profilePicture) {
    // console.log(`⚠️ ${debugLabel}: profilePictureが未定義またはnull`);
    return null;
  }

  // 既に完全なURLの場合はそのまま返す
  if (profilePicture.startsWith('https://') || profilePicture.startsWith('http://')) {
    // console.log(`✅ ${debugLabel}: 既に完全なURL - ${profilePicture}`);
    return profilePicture;
  }

  // 相対パスの場合はS3のベースURLを追加
  const fullUrl = `${S3_BASE_URL}${profilePicture}`;
  // console.log(`🔄 ${debugLabel}: 相対パスを変換 - ${profilePicture} -> ${fullUrl}`);
  
  return fullUrl;
};

/**
 * プロフィール画像の読み込みエラーをログに記録
 */
export const logImageLoadError = (url: string | null, debugLabel: string = 'Image') => {
  // console.log(`❌ ${debugLabel} 読み込みエラー:`);
  // console.log(`- URL: ${url}`);
  // console.log(`- URLタイプ: ${url ? (url.startsWith('http') ? '完全URL' : '相対パス') : 'null/undefined'}`);
  // console.log(`- 時刻: ${new Date().toISOString()}`);
};

/**
 * プロフィール画像の読み込み成功をログに記録
 */
export const logImageLoadSuccess = (url: string | null, debugLabel: string = 'Image') => {
  // console.log(`✅ ${debugLabel} 読み込み成功:`);
  // console.log(`- URL: ${url}`);
  // console.log(`- 時刻: ${new Date().toISOString()}`);
}; 