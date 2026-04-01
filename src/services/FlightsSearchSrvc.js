/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */


const MondeeDaoImpl = require('../daosimplements/MondeeDaoImpl');
const DownTownDaoImpl = require('../daosimplements/DownTownDaoImpl');
const MystiFlyDaoImpl = require('../daosimplements/MystiFlyDaoImpl');
const FlightsSearchSrvcImpl = require('./FlightsSearchSrvcImpl');
const TboDaoImpl = require('../daosimplements/TboDaoImpl');

const getFlightsSearchResults = (reqHeaders, res, reqBody, userAgentInfo, tData, callback) => {
  const travelType = reqBody.searchQuery.travelType
  const mondeeReq = MondeeDaoImpl.setMondiData(travelType, reqBody.searchQuery);
  const downTownReq = (tData.ut == 'IT Serve' || tData.ut == 'Agent') ? DownTownDaoImpl.setDownTownSearchReq(reqBody.searchQuery) : {};
  const mystiFlyReq = MystiFlyDaoImpl.setMystiFlySearchReq(travelType, reqBody.searchQuery, userAgentInfo);
  const tboReq = TboDaoImpl.setTboData(travelType, reqBody.searchQuery, userAgentInfo);
  const reqData = { mondeeReq, downTownReq, mystiFlyReq, tboReq };
  if (travelType == 'Multicity') {
    FlightsSearchSrvcImpl.setAsyncMcitySearchData(reqHeaders, res, reqData, reqBody, tData, userAgentInfo, callback);
  } else {
    FlightsSearchSrvcImpl.setAsyncFlightSearchData(reqHeaders, res, reqData, reqBody, tData, callback);
  }
  FlightsSearchSrvcImpl.createUserAgentData(userAgentInfo, tData, reqBody);
}

module.exports = {
  getFlightsSearchResults
};