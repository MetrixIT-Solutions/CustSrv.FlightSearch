/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

const FlightsSearchCntrlr = require('../../controllers/FlightsSearchCntrlr');

module.exports.controller = (app) => {

  app.get('/', FlightsSearchCntrlr.apiServerStatus);

  app.post('/inf365/custs/flights/search', FlightsSearchCntrlr.getFlightsSearchResults);

};
