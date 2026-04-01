/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

const MondieApiCalls = require('../MondieApiCalls');
const MondieSrvcImpl = require('./MondieSrvcImpl');
const SetRes = require('../SetRes');
const logger = require('../lib/logger');

const getMndeFlightsSearchResults = (tData, mondeeReq, reqBody, callback) => {
  MondieApiCalls.getFlightsSearchResults(mondeeReq, tData, (err, resObj) => {
    if (err) {
      logger.error('There was an Un-known Error occured in srvc/MondieeSrvc.js at getMndeFlightsSearchResults:' + err);
      const travelType = reqBody.searchQuery.travelType;
      const resData = travelType == 'Round Trip' ? {COMBO: []} : {ONEWAY: []};
      const data = finalResData(resData, reqBody.searchQuery);
      const er = SetRes.unKnownErr(data);
      callback(er);
    } else {
      MondieSrvcImpl.setData(tData, resObj, reqBody, '', callback);
    }
  });
}

const getMultiCitySearchResults = (tData, mondeeReq, reqBody, callback) => {
  setData(tData, mondeeReq.OriginDestination, mondeeReq, reqBody, 0, 0, {}, (resObj) => {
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
        routeType: reqBody.searchQuery.travelType,
        MULTICITY: []
      };
      const data = SetRes.noData(data1);
      callback(data);
    }
  });
}

module.exports = {
  getMndeFlightsSearchResults, getMultiCitySearchResults
};

const finalResData = (data, reqBody) => {
  return {
    gdsProvider: '',
    consolidator: 'gds1',
    cabinClass: reqBody.cabinClass,
    paxInfo: reqBody.paxInfo,
    routeType: reqBody.routeType,
    ...data
  };
}

const setData = (tData, originDestination, mondeeReq, reqBody, i, count, result, callback) => {
  if (i < originDestination.length) {
    const data = [originDestination[i]];
    const code = originDestination[i].DepartureLocationCode + '-' + originDestination[i].ArrivalLocationCode;
    mondeeReq['OriginDestination'] = data;
    MondieApiCalls.getFlightsSearchResults(mondeeReq, tData, (err, resObj) => {
      if(err){
        logger.error('There was an Un-known Error occured in srvc/MondieeSrvc.js at setData:' + err);
        setData(tData, originDestination, mondeeReq, reqBody, i + 1, count, result, callback);
      } else {
        MondieSrvcImpl.setData(tData, resObj, reqBody, code, (resObj1) => {
          const result1 = resObj1.resData.result;
          result[count] = result1;
          setData(tData, originDestination, mondeeReq, reqBody, i + 1, count+1, result, callback);
        });
      }
    });
  } else callback(result);
}
