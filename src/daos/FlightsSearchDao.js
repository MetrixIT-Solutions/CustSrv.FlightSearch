/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

const SetRes = require('../SetRes');
const logger = require('../lib/logger');
const CustsUserAgent = require('../schemas/CustsUserAgents');

const commonCreateFunc = (createData, callback) => {
  createData.save().then((uResObj) => {
    const result = SetRes.responseData(uResObj);
    callback(result);
  }).catch((error) => {
    logger.error('There was an Un-konwn Error occured in daos/FlightsSearchDao.js, at commonCreateFunc:' + error);
    const err = SetRes.unKnownErr({});
    callback(err);
  });
};

const getUserAgentData = (query, callback) => {
  CustsUserAgent.findOne(query).then((uResObj) => {
    if(uResObj && uResObj._id) {
      const result = SetRes.responseData(uResObj);
      callback(result);
    } else {
      const noData = SetRes.noData({});
      callback(noData);
    }
  }).catch((error) => {
    logger.error('Un-konwn Error occured in daos/FlightsSearchDao.js, at getUserAgentData:' + error);
    const err = SetRes.unKnownErr({});
    callback(err);
  });
}

const updateUserAgentData = (query, updateObj, callback) => {
  CustsUserAgent.findOneAndUpdate(query, { $set: updateObj }, { new: true }).then((resObj) => {
    if (resObj && resObj._id) {
      const sr = SetRes.responseData(resObj);
      callback(sr);
    } else {
      const uf = SetRes.updateFailed({});
      callback(uf);
    }
  }).catch((error) => {
    logger.error('Un-konwn Error in daos/FlightsSearchDao.js, at updateUserAgentData:' + error);
    const err = SetRes.unKnownErr({});
    callback(err);
  })
}

module.exports = {
  commonCreateFunc, getUserAgentData, updateUserAgentData
};
