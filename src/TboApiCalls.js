/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */
  

var axios = require('axios');
var config = require('config');

const getFlightsSearchResults = (data, callback) => {
  axios.post(config.tboSearchApi, data, {})
  .then((res) => callback(null, res.data)).catch((err) => {callback(err, {})});
};

module.exports = {
  getFlightsSearchResults
};
