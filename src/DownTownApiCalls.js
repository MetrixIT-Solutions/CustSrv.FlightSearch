/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */
  

var axios = require('axios');
var config = require('config');
const logger = require('../src/lib/logger');

const getFlightsSearchResults = (data, dtTData, callback) => {
  const downTownHeaders = {Authorization: `Bearer ${dtTData.token}`};
  const headers = { headers: downTownHeaders };
  axios.post(config.downTownSearchApi, data, headers)
    .then((res) => callback(null, res.data)).catch((err) => {callback(err, {})});
};

module.exports = {
  getFlightsSearchResults
};
