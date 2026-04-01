/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

const { v4: uuidv4 } = require('uuid');

const CommonSrvc = require('../../src/services/CommonSrvc');

const cuName = 'Guest';
const userType = 'Customer';

const createCustsUserAgent = (reqBody, userAgentData, tData) => {
  const data = setCustsUserAgentData(reqBody.searchQuery, userAgentData, tData);
  return data;
}

const getUserAgentData  = (userAgentData, tData) => {
  const uid = tData.iss ? {uid: tData.iss} : {};
  return { delFlag: false, ipv4: userAgentData.ipv4, ipv6: userAgentData.ipv6, bn: userAgentData.browserName, bv: userAgentData.browserVersion, ...uid }
}

const updateReqCount = (resObj, tData) => {
  const currentUTC = CommonSrvc.currUTCObj();
  return {
    reqCnt: resObj.reqCnt + 1,
    uuName: tData.fn || cuName,
    uDtStr: currentUTC.currUTCDtTmStr,
    uDtNum: currentUTC.currUTCDtTmNum
  };
}

const setFlightSearchData  = (searchQuery, tData) => {
  const setData = setSearchData(searchQuery, tData);
  return setData;
}

module.exports = {
  createCustsUserAgent, getUserAgentData, updateReqCount, setFlightSearchData
};

const setCustsUserAgentData = (search, userAgentData, tData) => {
  const _id = uuidv4();
  const currentUTC = CommonSrvc.currUTCObj();

  const routeInfos = [];
  search.routeInfos.map(item => routeInfos.push({
    fCityAirport: item.fromCityOrAirport.code,
    tCityAirport: item.toCityOrAirport.code,
    tDate: item.travelDate
  }));

  return {
    _id: uuidv4(),
    uid: tData.iss || '',

    cabinClass: search.cabinClass,
    paxInfo: {
      adult: search.paxInfo && search.paxInfo.ADULT,
      child: search.paxInfo && search.paxInfo.CHILD,
      infant: search.paxInfo && search.paxInfo.INFANT,
    },
    routeInfos,

    at: 'Web App',
    dt: userAgentData.deviceType,
    dos: userAgentData.osName,
    duId: userAgentData.deviceUniqueId || '',
    ma: userAgentData.macAddress || '',
    ipv4: userAgentData.ipv4 || '',
    ipv6: userAgentData.ipv6 || '',
    bn: userAgentData.browserName,
    bv: userAgentData.browserVersion,
    ua: userAgentData.ua,
    reqCnt: 1,
    cuType: userType,
    cUser: tData.iss || _id,
    cuName: tData.fn || cuName,
    cDtStr: currentUTC.currUTCDtTmStr,
    cDtNum: currentUTC.currUTCDtTmNum,
    uuType: userType,
    uUser: tData.iss ||_id,
    uuName: tData.fn || cuName,
    uDtStr: currentUTC.currUTCDtTmStr,
    uDtNum: currentUTC.currUTCDtTmNum
  };
}

const setSearchData  = (search, tData) => {
  const routeInfos = setRouteInfosData(search.routeInfos);
  const currentUTC = CommonSrvc.currUTCObj();
  const _id = uuidv4();
  return {
    _id: uuidv4(),
    cabinClass: search.cabinClass,
    paxInfo: {
      adult: search.paxInfo && search.paxInfo.ADULT,
      child: search.paxInfo && search.paxInfo.CHILD,
      infant: search.paxInfo && search.paxInfo.INFANT,
    },

    user: tData.uid ? tData.iss : '',
    refUID: tData.uid || '',
    name: tData.fn || search.name || '',
    mobCcNum: tData.mn || search.mobCcNum || '',
    email: tData.eid || search.email || '',

    routeInfos,

    st: search.searchType == 'regular' ? 'Regular' : search.searchType == 'itserve' ? 'IT Serve' : 'Student',
    travelType: search.travelType,
    cuType: userType,
    cUser: tData.iss || _id,
    cuName: tData.fn || cuName,
    cDtStr: currentUTC.currUTCDtTmStr,
    cDtNum: currentUTC.currUTCDtTmNum,
    uuType: userType,
    uUser: tData.iss ||_id,
    uuName: tData.fn || cuName,
    uDtStr: currentUTC.currUTCDtTmStr,
    uDtNum: currentUTC.currUTCDtTmNum
  };
}

const setRouteInfosData = (routeInfos) => {
  const data = routeInfos.map(item => ({
    fCity: item.fromAirportCity,
    tCity: item.toAirportCity,
    fAirportCode: item.fromCityOrAirport.code,
    tAirportCode: item.toCityOrAirport.code,
    fAirportName: item.fromAirportName,
    tAirportName: item.toAirportName,
    fCountry: item.fromAirportCountry,
    tCountry: item.toAirportCountry, 
    tDate: item.travelDate
  }));
  return data;
}