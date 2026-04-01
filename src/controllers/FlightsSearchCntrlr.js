/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

const util = require('../lib/util');
const SetRes = require('../SetRes');
const tokens = require('../tokens');
const FlightsSearchSrvc = require('../services/FlightsSearchSrvc');
const FSCntrlrVldns = require('./FlightsSearchCntrlrVldns');
var ip = require("ip");

const apiServerStatus = (req, res) => {
  const resObj = SetRes.apiServerStatus();
  util.sendApiResponse(res, resObj);
}

const getFlightsSearchResults = (req, res, next) => {
  const valid = FSCntrlrVldns.getFlightsSearchResults(req);
  if (valid.flag) {
    const userAgentInfo = JSON.parse(req.headers.inf365uiinfo);
    const ipv4 = ip.address('public', 'ipv4');
    const ipv6 = ip.address('public', 'ipv6');
    userAgentInfo['ipv4'] = ipv4;
    userAgentInfo['ipv6'] = ipv6;
    if (req.headers.inf365atoken) {
      tokens.custUserRefreshToken(req.headers.inf365atoken, res, tData => {
        const tv = FSCntrlrVldns.tokenValidation(tData);
        if (tv.flag) {
          FlightsSearchSrvc.getFlightsSearchResults(req.headers, res, req.body, userAgentInfo, tData.tokenData, (resObj) => {
            util.sendApiResponse(res, resObj);
          });
        } else {
          util.sendApiResponse(res, tv.result);
        }
      });
    } else {
      FlightsSearchSrvc.getFlightsSearchResults(req.headers, res, req.body, userAgentInfo, {}, (resObj) => {
        util.sendApiResponse(res, resObj);
      });
    }
  } else {
    util.sendApiResponse(res, valid.result);
  }
}


module.exports = {
  apiServerStatus, getFlightsSearchResults
};
