#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(NativeStorageBridge, NSObject)

RCT_EXTERN_METHOD(saveToUserDefaults:(NSString *)key value:(NSString *)value)
RCT_EXTERN_METHOD(getFromUserDefaults:(NSString *)key
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

@end
