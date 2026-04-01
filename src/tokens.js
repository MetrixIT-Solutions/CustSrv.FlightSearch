/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

var axios = require('axios');
var config = require('config');
var jwt = require('jsonwebtoken');
var qs = require('qs');
var moment = require('moment');

'use strict';
var crypto = require('crypto');

const ApiCalls = require('./ApiCalls')
var logger = require('./lib/logger');

const ENCRYPTION_KEY = config.criptoEncryptKey; // process.env.ENCRYPTION_KEY; // Must be 256 bits (32 characters)
const IV_LENGTH = 16; // For AES, this is always 16

const decodeApiKey = (apiKey) => {
  const voStr = decrypt(apiKey);
  const vndrObj = voStr ? JSON.parse(voStr) : {};
  return vndrObj;
}

/**
 * Begin: custUserRefreshToken
 * @param {string} reqToken string
 * @param {object} res
 * @return {function} callback function
 */
const custUserRefreshToken = (reqToken, res, callback) => {
  try {
    const currentDtNum = moment().valueOf();
    const jwtToken = decrypt(reqToken);
    const tokenData = jwt.verify(jwtToken, config.jwtSecretKey);
    const exp = moment().add(config.webSessionExpire, config.webSessionExpireType).valueOf();
    if(tokenData.exp >= currentDtNum) {
      if (!tokenData.its || (tokenData.its && tokenData.ite >= currentDtNum)) {
        if(tokenData.ut == 'Guest' || tokenData.sep >= currentDtNum) {
          const payload = setTokenPayload(tokenData, {ite: tokenData.ite, sep: tokenData.sep, exp});

          const jwtNewToken = jwt.sign(payload, config.jwtSecretKey);
          const token = encrypt(jwtNewToken);
          res.header('inf365atoken', token);
          callback({tokenData, isExpired: false, inf365atoken: token});
        } else {
          getUserSsnData(tokenData, exp, (token) => {
            const newToken = token !== 'error' ? token : reqToken;
            const newTokenData = token !== 'error' ? tokenData : null;
            res.header('inf365atoken', newToken);
            callback({tokenData: newTokenData, isExpired: false, inf365atoken: newToken});
          });
        }
      } else {
        getItserveSnapShot(tokenData, exp, currentDtNum, (token) => {
          const newToken = token !== 'error' ? token : reqToken;
          const newTokenData = token !== 'error' ? tokenData : null;
          res.header('inf365atoken', newToken);
          callback({tokenData: newTokenData, isExpired: false, inf365atoken: newToken});
        });
      }
    } else {
      res.header('inf365atoken', reqToken);
      callback({tokenData, isExpired: true, inf365atoken: reqToken});
    }
  } catch(error) {
    logger.error('src/tokens.js - custUserRefreshToken: Un-Known Error: ' + error);
    res.header('inf365atoken', reqToken);
    callback(null);
  }
}
// --- End: custUserRefreshToken

// --- Begin: custUserTokenDecode
const custUserTokenDecode = (reqToken) => {
  try {
    const currentDtNum = moment().valueOf();
    const jwtToken = decrypt(reqToken);
    const tokenData = jwt.decode(jwtToken, config.jwtSecretKey);
    if(tokenData.exp >= currentDtNum) {
      return {tokenData, isExpired: false};
    } else {
      return {tokenData, isExpired: true};
    }
  } catch(error) {
    logger.error('src/tokens.js - custUserTokenDecode: Un-Known Error: ' + error);
    return null;
  }
}
// --- End: custUserTokenDecode

// --- Begin: accessTokenValidation
const accessTokenValidation = (reqToken, res, tokenType, callback) => {
  try {
    if(reqToken) {
      const tokenObj = custUserRefreshToken(reqToken, res, tokenType);
      if (tokenObj && !tokenObj.isExpired) {
        callback({httpStatus: 200, status: '200', tokenData: tokenObj.tokenData});
      } else if (tokenObj && tokenObj.isExpired) {
        logger.error('src/tokens.js - accessTokenValidation: Error: Access token has been expired');
        callback({httpStatus: 400, status: '190', tokenData: {}});
      } else {
        logger.error('src/tokens.js - accessTokenValidation: Error: Access token decode failed');
        callback({httpStatus: 400, status: '191', tokenData: {}});
      }
    } else {
      logger.error('src/tokens.js - accessTokenValidation: Error: Access token is required');
      callback({httpStatus: 400, status: '192', tokenData: {}});
    }
  } catch(error) {
    logger.error('src/tokens.js - accessTokenValidation: Un-Known Error: ' + error);
    callback({httpStatus: 500, status: '199', tokenData: {}});
  }
}
// --- End: accessTokenValidation

const custUserDowntownToken = (dtToken, res, callback) => {
  try {
    if (dtToken) {
      const currentDtNum = moment().valueOf();
      const jwtToken = decrypt(dtToken);
      const tokenData = jwt.verify(jwtToken, config.jwtSecretKey);
      if (tokenData.expt >= currentDtNum) {
        res.header('inf365dttoken', dtToken);
        callback(tokenData);
      } else {
        downTokenRes(res, callback);
      }
    } else {
      downTokenRes(res, callback);
    }
  } catch (error) {
    logger.error('src/tokens.js - custUserDowntownToken: Un-Known Error: ' + error);
    callback(null);
  }
}

/**
 * @param {string} text string
 * @return {string}
 */
const encrypt = (text) => {
  let iv = crypto.randomBytes(IV_LENGTH);
  let cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
  let encrypted = cipher.update(text);

  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

/**
 * @param {string} text string
 * @return {string}
 */
const decrypt = (text) => {
  let textParts = text.split(':');
  let iv = Buffer.from(textParts.shift(), 'hex');
  let encryptedText = Buffer.from(textParts.join(':'), 'hex');
  let decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
  let decrypted = decipher.update(encryptedText);

  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}


module.exports = {
  decodeApiKey, custUserRefreshToken, custUserTokenDecode,
  accessTokenValidation, custUserDowntownToken,
  decrypt, encrypt
}

const downTokenRes = (res, callback) => {
  downtownGetToken(dtRes => {
    const jwtToken = jwt.sign(dtRes, config.jwtSecretKey);
    const token = encrypt(jwtToken);
    res.header('inf365dttoken', token);
    callback(dtRes);
  });
}

const downtownGetToken = (callback) => {
  const data = qs.stringify({ grant_type: 'password', username: config.downTownUsrName, password: config.downtownPswrd });
  const headers = {headers: {"Authorization": "Basic " + config.downtownAuth}};
  axios.post(config.downtownGetTokenAPI, data, headers).then((res) => {
    const expt = moment().add(55, 'minutes').valueOf();
    callback({token: res.data.access_token, expt})
  }).catch((err) => {
    logger.error('There was an Un-konwn Error occured downtownGetToken :' + JSON.stringify(err));
    callback({token: '', expt: 0});
  });
}

const getItserveSnapShot = (tokenData, exp, currentDtNum, callback) => {
  const reqData = {token: tokenData.itt};
  ApiCalls.getItserveData(reqData, (err, resObj) => {
    if (resObj.status == '200' &&  resObj?.resData.result.value?.user?.verified) {
      if(tokenData.sep >= currentDtNum) {
        const payload = setTokenPayload(tokenData, {ite, sep: tokenData.sep, exp});

        const jwtNewToken = jwt.sign(payload, config.jwtSecretKey);
        const token = encrypt(jwtNewToken);
        callback(token);
      } else {
        const payload = setTokenPayload(tokenData, {ite, sep: tokenData.sep, exp});
        getUserSsnData(payload, exp, (token) => {
          callback(token);
        });
      }
    } else {
      logger.error('src/tokens.js - getItserveSnapShot: ' + JSON.stringify(err));
      callback('NA');  
    }
  });
}

const getUserSsnData = (tokenData, exp, callback) => {
  const sep = moment().add(5, 'minutes').valueOf();
  ApiCalls.getUserSsnData(tokenData, (err, resObj) => {
    if (resObj.status == '200') {
      const usrTknData = resObj.resData.result;
      // ----------- Set User Data In tokenData ------------/
      const payload = setTokenPayload(usrTknData, {ite: tokenData.ite, sep, exp});

      const jwtNewToken = jwt.sign(payload, config.jwtSecretKey);
      const token = encrypt(jwtNewToken);
      callback(token);
    } else if(resObj.status == '204') {
      callback('NA');
    } else {
      logger.error('src/tokens.js - getUserSsnData: ' + JSON.stringify(err));
      callback('error');
    }
  });
}

const setTokenPayload = (tokenData, newData) => {
  const payload = {
    iss: tokenData.iss,
    uc: tokenData.uc,
    sk: tokenData.sk,
    uid: tokenData.uid,
    mp: tokenData.mp,
    pn: tokenData.pn,
    fn: tokenData.fn,
    ln: tokenData.ln,
    mn: tokenData.mn,
    eid: tokenData.eid,
    its: tokenData.its,
    itt: tokenData.itt,
    ut: tokenData.ut,
    dp: tokenData.dp,
    sa: tokenData.sa,
    ...newData
  };
  return payload;
}