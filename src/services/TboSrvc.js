/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

const TboApiCalls = require('../TboApiCalls');
const ApiCalls = require('../ApiCalls');
const TboSrvcImpl = require('./TboSrvcImpl');
const SetRes = require('../SetRes');
const logger = require('../lib/logger');
const tokens = require('../tokens');

const getTboFlightsSearchResults = (reqHeaders, res, tboReq, reqBody, tData, callback) => {
  ApiCalls.getTboTokenId((err, tboTData) => {
    tboReq['TokenId'] = tboTData.TokenId;
    TboApiCalls.getFlightsSearchResults(tboReq, (err, resObj) => {
      const travelType = reqBody.searchQuery.travelType;
      if (err) {
        logger.error('There was an Un-known Error occured in srvc/TboSrvc.js at getTboFlightsSearchResults:' + err);
        const resData = travelType == 'Round Trip' ? { COMBO: [] } : { ONEWAY: [] };
        const data = finalResData(resData, reqBody.searchQuery);
        const er = SetRes.unKnownErr(data);
        callback(er);
      } else if (resObj && resObj.Response && resObj.Response.Error && resObj.Response.Error.ErrorMessage) {
        logger.error('There was an Un-known Error occured in srvc/TboSrvc.js at getTboFlightsSearchResults:' + resObj.Response.Error.ErrorMessage);
        const resData = travelType == 'Round Trip' ? { COMBO: [] } : { ONEWAY: [] };
        const data = finalResData(resData, reqBody.searchQuery);
        const er = SetRes.unKnownErr(data);
        callback(er);
      } else if (resObj && resObj.Response && resObj.Response.Results && resObj.Response.Results.length) {
        setData(resObj, reqBody, tData, callback);
      } else {
        const resData = travelType == 'Round Trip' ? { COMBO: [] } : { ONEWAY: [] };
        const data = finalResData(resData, reqBody.searchQuery);
        const nd = SetRes.noData(data);
        callback(nd);
      }
    });
  });
}

const finalResData = (data, reqBody) => {
  return {
    gdsProvider: '',
    consolidator: 'gds4',
    cabinClass: reqBody.cabinClass,
    paxInfo: reqBody.paxInfo,
    routeType: reqBody.routeType,
    ...data
  };
}

const getTboMcityFlightsSearchResults = (reqHeaders, res, tboReq, reqBody, tData, callback) => {
  ApiCalls.getTboTokenId((err, tboTData) => {
    tboReq['TokenId'] = tboTData.TokenId;
    ApiCalls.getCurrencyData((resObj1) => {
      if (resObj1.status == '200') {
        const resData = resObj1.resData.result;
        const inrData = resData.currencies.USDINR;
        setMulticity(tboReq, reqBody, inrData, tData, callback);
      } else {
        ApiCalls.getCurrencyPriceData((resObj2) => {
          if (resObj2.success) {
            const inrData = resObj2.quotes.USDINR;
            setMulticity(tboReq, reqBody, inrData, tData, callback);
          } else {
            const resData = { MULTICITY: {} };
            const data = finalResData(resData, reqBody.searchQuery);
            const nd = SetRes.noData(data);
            callback(nd);
          }
        });
      }
    });
  });
}

module.exports = {
  getTboFlightsSearchResults, getTboMcityFlightsSearchResults
}

const setData = (resObj, reqBody, tData, callback) => {
  const travelType = reqBody.searchQuery.travelType;
  ApiCalls.getCurrencyData((resObj1) => {
    if (resObj1.status == '200') {
      const resData = resObj1.resData.result;
      const inrData = resData.currencies.USDINR;
      TboSrvcImpl.setSearchData(tData, resObj, inrData, reqBody, callback);
    } else {
      ApiCalls.getCurrencyPriceData((resObj2) => {
        if (resObj2.success) {
          const inrData = resObj2.quotes.USDINR;
          TboSrvcImpl.setSearchData(tData, resObj, inrData, reqBody, callback);
        } else {
          const resData = travelType == 'Round Trip' ? { COMBO: [] } : { ONEWAY: [] };
          const data = finalResData(resData, reqBody.searchQuery);
          const er = SetRes.unKnownErr(data);
          callback(er);
        }
      });
    }
  });
}

const setMulticity = (tboReq, reqBody, inrData, tData, callback) => {
  setMcityData(0, tboReq, tboReq.Segments, reqBody, inrData, tData, 0, {}, (resObj) => {
    if (resObj[0] && resObj[0].length > 0) {
      const resData = { MULTICITY: resObj };
      const data = finalResData(resData, reqBody.searchQuery);
      const rD = SetRes.responseData(data);
      callback(rD);
    } else {
      const resData = { MULTICITY: {} };
      const data = finalResData(resData, reqBody.searchQuery);
      const nd = SetRes.noData(data);
      callback(nd);
    }
  });
}

const setMcityData = (i, tboReq, Segments, reqBody, inrData, tData, count, result, callback) => {
  if (i < Segments.length) {
    const data = Segments[i];
    tboReq['Segments'] = [data];
    tboReq['JourneyType'] = '1';
    TboApiCalls.getFlightsSearchResults(tboReq, (err, resObj) => {
      if (err) {
        logger.error('There was an Un-known Error occured in srvc/TboSrvc.js' + ' at setMcityData:' + err);
        setMcityData(i + 1, tboReq, Segments, reqBody, inrData, tData, count, result, callback)
      } else if (resObj && resObj.Response && resObj.Response.Error && resObj.Response.Error.ErrorMessage) {
        logger.error('There was an Un-known Error occured in srvc/TboSrvc.js' + ' at getTboFlightsSearchResults:' + resObj.Response.Error);
        const resData = travelType == 'Round Trip' ? { COMBO: [] } : { ONEWAY: [] };
        const data = finalResData(resData, reqBody.searchQuery);
        const er = SetRes.unKnownErr(data);
        callback(er);
      } else if (resObj && resObj.Response && resObj.Response.Results && resObj.Response.Results.length) {
        setMulticityData(tData, resObj, inrData, reqBody, (resObj1) => {
          if (resObj1 && resObj1.length > 0) {
            result[count] = resObj1;
            setMcityData(i + 1, tboReq, Segments, reqBody, inrData, tData, count + 1, result, callback)
          } else {
            setMcityData(i + 1, tboReq, Segments, reqBody, inrData, tData, count, result, callback)
          }
        });
      } else {
        setMcityData(i + 1, tboReq, Segments, reqBody, inrData, tData, count, result, callback)
      }
    });
  } else {
    callback(result);
  }
}

const setMulticityData = (tData, data, inrData, reqBody, callback) => {
  TboSrvcImpl.setSearchData(tData, data, inrData, reqBody, (resObj1) => {
    if (resObj1.length) {
      callback(resObj1);
    } else {
      callback([]);
    }
  });
}