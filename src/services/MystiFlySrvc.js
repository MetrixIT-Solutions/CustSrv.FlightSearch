/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

var moment = require('moment');

const MystiFlyApiCalls = require('../MystiFlyApiCalls');
const MystiFlySrvcImpl = require('./MystiFlySrvcImpl');
const MystiFlyDaoImpl = require('../daosimplements/MystiFlyDaoImpl');
const SetRes = require('../SetRes');
const logger = require('../lib/logger');

const getMstyFlightsSearchResults = (mystiFlyReq, reqBody, tData, callback) => {
  MystiFlyApiCalls.getFlightsSearchResults(mystiFlyReq, (err, resObj) => {
    const travelType = reqBody.searchQuery.travelType;
    if (err) {
      logger.error('There was an Un-known Error occured in srvc/MystiFlySrvc.js at getMstyFlightsSearchResults:' + err);
      const resData = travelType == 'Round Trip' ? {COMBO: []} : {ONEWAY: []};
      const data = finalResData(resData, reqBody.searchQuery);
      const er = SetRes.unKnownErr(data);
      callback(er);
    } else if (resObj && resObj.Success) {
      MystiFlySrvcImpl.setSearchData(tData, resObj.Data, reqBody, callback);
    } else {
      const resData = travelType == 'Round Trip' ? {COMBO: []} : {ONEWAY: []};
      const data = finalResData(resData, reqBody.searchQuery);
      const noData = SetRes.noData(data);
      callback(noData);
    }
  });
}


const finalResData = (data, reqBody) => {
  return {
    gdsProvider: '',
    consolidator: 'gds3',
    cabinClass: reqBody.cabinClass,
    paxInfo: reqBody.paxInfo,
    routeType: reqBody.routeType,
    ...data
  };
}

const getMstyMcityFlightsSearchResults = (mystiFlyReq, reqBody, tData, userAgentInfo, callback) => {
  setMcityData(0, mystiFlyReq.OriginDestinationInformations, mystiFlyReq, reqBody, tData, 0, {}, userAgentInfo, (resObj) => {
    if (resObj[0] && resObj[0].length > 0) {
      const data1 = {
        cabinClass: reqBody.searchQuery.cabinClass,
        paxInfo: reqBody.searchQuery.paxInfo,
        routeType: reqBody.searchQuery.routeType,
        MULTICITY: resObj
      };
      const data = SetRes.responseData(data1);
      callback(data);
    } else {
      const data1 = {
        cabinClass: reqBody.searchQuery.cabinClass,
        paxInfo: reqBody.searchQuery.paxInfo,
        routeType: reqBody.searchQuery.routeType,
        MULTICITY: []
      };
      const data = SetRes.noData(data1);
      callback(data);
    }
  });
}

module.exports = {
  getMstyFlightsSearchResults, getMstyMcityFlightsSearchResults
};

const setMcityData = (i, OriginDestinationInformations, mystiFlyReq, reqBody, tData, count, result, userAgentInfo, callback) => {
  if (i < OriginDestinationInformations.length) {
    const currentDateTime  = moment.utc().format('YYYYMMDDHHmmss')
    const data = OriginDestinationInformations[i];
    mystiFlyReq['OriginDestinationInformations'] = [data];
    mystiFlyReq['ConversationId'] = userAgentInfo.ipv4 + currentDateTime + (i + 1);
    mystiFlyReq.TravelPreferences['AirTripType'] = 'Oneway';
    MystiFlyApiCalls.getFlightsSearchResults(mystiFlyReq, (err, resObj) => {
      if (err) {
        logger.error('There was an Un-known Error occured in srvc/MystiFlySrvc.js at setMcityData:' + err);
        setMcityData(i + 1, OriginDestinationInformations, mystiFlyReq, reqBody, tData, count, result, userAgentInfo, callback);
      } else if (resObj && resObj.Success) {
        setData(tData, resObj.Data, reqBody, (resObj1) => {
          if(resObj1.length) {
            result[i] = resObj1;
            setMcityData(i + 1, OriginDestinationInformations, mystiFlyReq, reqBody, tData, count+1, result, userAgentInfo, callback);
          } else {
            setMcityData(i + 1, OriginDestinationInformations, mystiFlyReq, reqBody, tData, count, result, userAgentInfo, callback);
          }
        })
      } else {
        setMcityData(i + 1, OriginDestinationInformations, mystiFlyReq, reqBody, tData, count, result, userAgentInfo, callback);
      }
    });
  } else {
    callback(result);
  }
}

const setData = (tData, data, reqBody, callback) => {
  MystiFlySrvcImpl.setSearchData(tData, data, reqBody, (resObj1) => {
    if (resObj1.length) {
      callback(resObj1);
    } else {
      callback([]);
    }
  });
}
