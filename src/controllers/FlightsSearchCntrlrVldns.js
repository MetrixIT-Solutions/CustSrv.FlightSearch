/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

const SetRes = require('../SetRes');

const getFlightsSearchResults = (req) => {
  const reqBody = JSON.stringify(req.body);
  if (reqBody.searchQuery || !req.headers.inf365uiinfo) {
    const ma = SetRes.mandatory();
    return { flag: false, result: ma };
  } else {
    return { flag: true };
  }
};

const tokenValidation = (tData) => {
  if (!tData) {
    const it = SetRes.tokenInvalid();
    return { flag: false, result: it };
  } else if (tData.isExpired) {
    const te = SetRes.tokenExpired();
    return { flag: false, result: te };
  // } else if (tData.tokenData && tData.tokenData.tt !== tType) {
  //   const ad = SetRes.invalidAccess();
  //   return { flag: false, result: ad };
  } else {
    return { flag: true };
  }
};

module.exports = {
  getFlightsSearchResults, tokenValidation
};
