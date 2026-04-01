/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */


const DownTownApiCalls = require('../DownTownApiCalls');
const DownTownSrvcImpl = require('./DownTownSrvcImpl');
const SetRes = require('../SetRes');
const logger = require('../lib/logger');
const tokens = require('../tokens');

const getDntwnFlightsSearchResults = (reqHeaders, res, downTownReq, reqBody, tData, callback) => {
  tokens.custUserDowntownToken(reqHeaders.inf365dttoken, res, dtTData => {
    DownTownApiCalls.getFlightsSearchResults(downTownReq, dtTData, (err, resObj) => {
      const travelType = reqBody.searchQuery.travelType;
      if (err) {
        logger.error('There was an Un-known Error occured in srvc/DownTownSrvc.js' + ' at getDntwnFlightsSearchResults:' + err);
        const resData = travelType == 'Round Trip' ? { COMBO: [] } : { ONEWAY: [] };
        const data = finalResData(resData, reqBody.searchQuery);
        const er = SetRes.unKnownErr(data);
        callback(er);
      } else if (resObj && resObj.offers && resObj.offers.length > 0) {
        setData(resObj, reqBody, tData, callback);
      } else {
        const resData = travelType == 'Round Trip' ? { COMBO: [] } : { ONEWAY: [] };
        const data = finalResData(resData, reqBody.searchQuery);
        const noData = SetRes.noData(data);
        callback(noData);
      }
    });
  });
}

const finalResData = (data, reqBody) => {
  return {
    gdsProvider: '',
    consolidator: 'gds2',
    cabinClass: reqBody.cabinClass,
    paxInfo: reqBody.paxInfo,
    routeType: reqBody.routeType,
    ...data
  };
}

const getDwnTnMcityFlightsSearchResults = (reqHeaders, res, downTownReq, reqBody, tData, callback) => {
  tokens.custUserDowntownToken(reqHeaders.inf365dttoken, res, dtTData => {
    setMcityData(0, downTownReq, downTownReq.flights, reqBody, dtTData, tData, 0, {}, (resObj) => {
      const data1 = {
        cabinClass: reqBody.searchQuery.cabinClass,
        paxInfo: reqBody.searchQuery.paxInfo,
        routeType: reqBody.searchQuery.routeType,
        MULTICITY: resObj
      };
      if (resObj[0] && resObj[0].length > 0) {
        data1['MULTICITY'] = resObj
        const data = SetRes.responseData(data1);
        callback(data);
      } else {
        data1['MULTICITY'] = [];
        const data = SetRes.noData(data1);
        callback(data);
      }
    });
  });
}

module.exports = {
  getDntwnFlightsSearchResults, getDwnTnMcityFlightsSearchResults
};

const setData = (resObj, reqBody, tData, callback) => {
  DownTownSrvcImpl.setSearchData(tData, resObj, reqBody, callback);
}

const setMcityData = (i, downTownReq, flights, reqBody, dtTData, tData, count, result, callback) => {
  if(i < flights.length) {
    const data = flights[i];
    downTownReq['flights'] = [data];
    DownTownApiCalls.getFlightsSearchResults(downTownReq, dtTData, (err, resObj) => {
      if (err) {
        logger.error('There was an Un-known Error occured in srvc/DownTownSrvc.js at setMcityData:' + err);
        setMcityData(i + 1, downTownReq, flights, reqBody, tData, count, result, callback)
      } else if (resObj && resObj.offers && resObj.offers.length > 0) {
        setData(resObj, reqBody, tData, (resObj) => {
        if(resObj && resObj.length > 0){
          result[count] = resObj;
          setMcityData(i + 1, downTownReq, flights, reqBody, dtTData, tData, count+1, result, callback)
        } else {
          setMcityData(i + 1, downTownReq, flights, reqBody, dtTData, tData, count, result, callback)
        }
        });
      } else {
        setMcityData(i + 1, downTownReq, flights, reqBody, dtTData, tData, count, result, callback)
      }
    });
  } else {
    callback(result);
  }
}
