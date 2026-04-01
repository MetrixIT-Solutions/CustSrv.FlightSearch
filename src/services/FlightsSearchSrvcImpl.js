/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

const async = require('async');
const logger = require('../lib/logger');

const MondieeSrvc = require('./MondieeSrvc');
const DownTownSrvc = require('./DownTownSrvc');
const MystiFlySrvc  = require('./MystiFlySrvc');
const TboSrvc  = require('./TboSrvc');
const CustsUserAgent = require('../schemas/CustsUserAgents');
const FlightsSearchDao = require('../daos/FlightsSearchDao');
const FlightsSearchDaoImpl = require('../daosimplements/FlightsSearchDaoImpl');
const FlightsSearches = require('../schemas/FlightsSearches');
const FlightsSearchesClsd = require('../schemas/FlightsSearchesClsd');
const SetRes = require('../SetRes');

const setAsyncMcitySearchData = (reqHeaders, res, reqData, reqBody, tData, userAgentInfo, callback1) => {
  const travelType = reqBody.searchQuery.travelType;
  const currency = reqBody.searchQuery.currency;
  const {mondeeReq, downTownReq, mystiFlyReq, tboReq} = reqData;
  async.parallel([
    function (callback) {
      MondieeSrvc.getMultiCitySearchResults(tData, mondeeReq, reqBody, (resObj1) => {
        callback(null, resObj1);
      });
      // callback(null, {resData: {result: {MULTICITY: null}}});
    },
    function (callback) {
      // if(tData.ut == 'IT Serve' || tData.ut == 'Agent'){
      //   DownTownSrvc.getDwnTnMcityFlightsSearchResults(reqHeaders, res, downTownReq, reqBody, tData, (resObj2) => {
      //     callback(null, resObj2);
      //   });
      // } else callback(null, {resData: {result: {MULTICITY: null}}});
      callback(null, {resData: {result: {MULTICITY: null}}});
    },
    function (callback) {
      if(currency == 'USD') {
        MystiFlySrvc.getMstyMcityFlightsSearchResults(mystiFlyReq, reqBody, tData, userAgentInfo, (resObj3) => {
          callback(null, resObj3);
        });
      } else callback(null, {resData: {result: {MULTICITY: null}}});
    },
    function (callback) {
      if(currency == 'INR') {
        TboSrvc.getTboMcityFlightsSearchResults(reqHeaders, res, tboReq, reqBody, tData, (resObj3) => {
          callback(null, resObj3);
        });
      } else callback(null, {resData: {result: {MULTICITY: null}}});
    },
  ], function (err, result) {
    if (err) {
      logger.error('There was an Un-known Error occured in srvc/FlightsSearchSrvc.js at getFlightsSearchResults:' + err);
    }
    let obj = { cabinClass: reqBody.searchQuery.cabinClass, paxInfo: reqBody.searchQuery.paxInfo, routeType: travelType};
    if (result) {
      const mondeeData = result[0].resData.result.MULTICITY ? result[0].resData.result.MULTICITY : {};
      const downTownData = result[1].resData.result.MULTICITY ? result[1].resData.result.MULTICITY : {};
      const mystiFlyData = result[2].resData.result.MULTICITY ? result[2].resData.result.MULTICITY : {};
      const tboData = result[3].resData.result.MULTICITY ? result[3].resData.result.MULTICITY : {};
      const data = {mondeeData, downTownData, mystiFlyData, tboData}
      setMcityData(0, data, {}, reqBody, (resObj) => {
        sendResData(obj, resObj, travelType, callback1)
      });
    } else {
      sendResData(obj, {}, travelType, callback1)
    }
  });
}

const setAsyncFlightSearchData = (reqHeaders, res, reqData, reqBody, tData, callback) => {
  const { mondeeReq, downTownReq, mystiFlyReq, tboReq } = reqData;
  const travelType = reqBody.searchQuery.travelType;
  const currency = reqBody.searchQuery.currency;
  async.parallel([
    function (cb) {
      MondieeSrvc.getMndeFlightsSearchResults(tData, mondeeReq, reqBody, (resObj1) => {
        cb(null, resObj1);
      });
      // cb(null, {resData: {result: {ONEWAY: null, COMBO: null}}});
    },
    function (cb) {
      // if(tData.ut == 'IT Serve' || tData.ut == 'Agent'){
      //   DownTownSrvc.getDntwnFlightsSearchResults(reqHeaders, res, downTownReq, reqBody, tData, (resObj2) => {
      //     cb(null, resObj2);
      //   });
      // } else cb(null, {resData: {result: {ONEWAY: null, COMBO: null}}});
      cb(null, {resData: {result: {ONEWAY: null, COMBO: null}}});
    },
    function (cb) {
      if (currency == 'USD') {
        MystiFlySrvc.getMstyFlightsSearchResults(mystiFlyReq, reqBody, tData, (resObj3) => {
          cb(null, resObj3);
        });
      } else cb(null, {resData: {result: {ONEWAY: null, COMBO: null}}});
    },
    function (cb) {
      if(currency == 'INR') {
        TboSrvc.getTboFlightsSearchResults(reqHeaders, res, tboReq, reqBody, tData, (resObj4) => {
          cb(null, resObj4);
        });
      } else cb(null, { resData: { result: { ONEWAY: null, COMBO: null } } });
    },
  ], function (err, result) {
    let obj = { cabinClass: reqBody.searchQuery.cabinClass, paxInfo: reqBody.searchQuery.paxInfo, routeType: travelType};
    if (err) {
      logger.error('There was an Un-known Error occured in srvc/FlightsSearchSrvc.js at getFlightsSearchResults:' + err);
    }
    if (result) {
      const mondeeData = travelType == 'One Way' ? result[0].resData.result.ONEWAY ? result[0].resData.result.ONEWAY : [] : result[0].resData.result.COMBO ? result[0].resData.result.COMBO : [];
      const downTownData = travelType == 'One Way' ? result[1].resData.result.ONEWAY ? result[1].resData.result.ONEWAY : [] : result[1].resData.result.COMBO ? result[1].resData.result.COMBO : [];
      const mystiFlyData = travelType == 'One Way' ? result[2].resData.result.ONEWAY ? result[2].resData.result.ONEWAY : [] : result[2].resData.result.COMBO ? result[2].resData.result.COMBO : [];
      const tboData = travelType == 'One Way' ? result[3].resData.result.ONEWAY ? result[3].resData.result.ONEWAY : [] : result[3].resData.result.COMBO ? result[3].resData.result.COMBO : [];

      const totalData  = [...mondeeData, ...downTownData, ...mystiFlyData, ...tboData]; // [ ...mondeeData ]; //

      if(totalData.length > 0){
        setData(totalData, (resData) => sendResData(obj, resData, travelType, callback));
      } else {
        const res = SetRes.noData({});
        callback(res);
      }
    } else {
      sendResData(obj, [], travelType, callback);
    }
  });
}

const createUserAgentData = (userAgentInfo, tData, reqBody) => {
  const query = FlightsSearchDaoImpl.getUserAgentData(userAgentInfo, tData);
  FlightsSearchDao.getUserAgentData(query, (resObj1) => {
    if(resObj1.status == '200') {
      const updateObj = FlightsSearchDaoImpl.updateReqCount(resObj1.resData.result, tData);
      FlightsSearchDao.updateUserAgentData(query, updateObj, (resObj2) => {});
    } else {
      const userAgentObj = FlightsSearchDaoImpl.createCustsUserAgent(reqBody, userAgentInfo, tData);
      const userAgentData = new CustsUserAgent(userAgentObj);
      FlightsSearchDao.commonCreateFunc(userAgentData, (resObj) => { });
    }
  });
  const searchObj = FlightsSearchDaoImpl.setFlightSearchData(reqBody.searchQuery, tData);
  const searchData = new FlightsSearches(searchObj);
  FlightsSearchDao.commonCreateFunc(searchData, (resObj) => { 
      const searchData = new FlightsSearchesClsd(searchObj);
      FlightsSearchDao.commonCreateFunc(searchData, (resObj1) => { });
  });
}

module.exports = {
  setAsyncMcitySearchData, setAsyncFlightSearchData, createUserAgentData
};

const setMcityData = (i, data, result, reqBody, callback) => {
  const {mondeeData, downTownData, mystiFlyData, tboData} = data;
  const routeInfos = reqBody.searchQuery && reqBody.searchQuery.routeInfos;

  if(i < routeInfos.length){
    const mData =  mondeeData[i] && mondeeData[i].length > 0 ? mondeeData[i] : [];
    const dtnData =  downTownData[i] && downTownData[i].length ? downTownData[i] : [];
    const mystData =  mystiFlyData[i] && mystiFlyData[i].length ? mystiFlyData[i] : [];
    const tbData =  tboData[i] && tboData[i].length ? tboData[i] : [];
    const totalData = [...mData, ...dtnData, ...mystData, ...tbData];
    setData(totalData, (resObj1) => {
      if(resObj1.length){
        result[i] = resObj1;
        setMcityData(i + 1, data, result, reqBody, callback)
      } else {
        result[i] = [];
        setMcityData(i + 1, data, result, reqBody, callback)
      }
    })
  } else {
    callback(result);
  }
}

const setData = (totalData, callback) => {
  let commonData = []; let uniqueData = []
  totalData.forEach((item) => {
    const filteredData = totalData.filter((item1) => item1.routeID == item.routeID);
    if(filteredData.length > 1){
      const data = sortPriceData(filteredData);
      commonData.push(data[0]);
    } else {
      uniqueData.push(filteredData[0])
    }
  });

  const cData = removeDuplicates(commonData, it => it.routeID);
  let data = [...cData, ...uniqueData];
  callback(data);
}

const sortPriceData = (filteredData) => {
  const sortedFlights = [...filteredData];
  sortedFlights.sort((flightA, flightB) => {
    const baseFareA = flightA.totalPriceInfo[0]?.fDetail?.ADInfo?.frC?.NF;
    const baseFareB = flightB.totalPriceInfo[0]?.fDetail?.ADInfo?.frC?.NF;
      return baseFareA - baseFareB;
  });
  return sortedFlights
}

const sendResData = (obj, data, travelType, callback) => {
  if(travelType == 'One Way'){
    obj['ONEWAY'] = data;
    const res = SetRes.responseData(obj)
    callback(res);
  } else if(travelType == 'Round Trip'){
    obj['COMBO'] = data;
    const res = SetRes.responseData(obj)
    callback(res);
  } else {
    obj['MULTICITY'] = data;
    const res = SetRes.responseData(obj)
    callback(res);
  }
}

const removeDuplicates = (data, key) => {
  return [
    ...new Map(
      data.map(x => [key(x), x])
    ).values()
  ]
}
