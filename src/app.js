$(function(){
    class Parts{
        constructor(elemType, classes, _properties){
            this.element = this.createElement(elemType, classes)
        }
        createElement(elemType,classes){
            let listClass = classes.join(" ");
            let newElement = $(`<${elemType}>`)
            .addClass(listClass)
            return newElement[0];
        }
    }

    class BattleShipGame extends Parts{
        constructor(player1Name, player2Name, speedTime){
            super("div",["game"],null);
            this.gameInfo = new GameInfo();
            this.battleField = new BattleField(player1Name, player2Name);
            this.poster = new Poster();
            this.speedTime = speedTime;
            this.isShipHidden = true;
            this.player1 = this.battleField.players[0];
            this.player2 = this.battleField.players[1];
            this.board1 = this.battleField.boards[0];
            this.board2 = this.battleField.boards[1];
            this.currentPlayer = this.player1;
            this.opponentPlayer = this.player2;
            this.isHit;
            this.assignBoard();
            this.renderElements();
            this.addEventListeners();
            this.roundCounter = 1;
            this.roundTimeout;
            this.start();
        }

        addEventListeners(){
            this.addEventListenersShip();
            this.addEventListenersModifySpeed();
        }

        addEventListenersShip(){
            let thisClass = this;
            let shipShowToggleElement = $(this.gameInfo.element).find("#shipShow");
            $(shipShowToggleElement).on("change",function(){
                if(thisClass.isShipHidden){
                    thisClass.isShipHidden = false;
                    thisClass.renderShips(true)
                }else{
                    thisClass.renderShips(false)
                    thisClass.isShipHidden = true;
                }
            })
            shipShowToggleElement.trigger("click");
        }

        addEventListenersModifySpeed(){
            let thisClass = this;
            let buttonSpeed = $(this.gameInfo.element).find("button");
            for(let i = 0; i < 2; i++){
                $(buttonSpeed[i]).on("click", function(){
                    clearTimeout(thisClass.roundTimeout);
                    if(this.id === "btn-increase"){
                        let increment = 500;
                        if(thisClass.speedTime <= 1000){
                            increment = thisClass.speedTime/5;
                        }
                        thisClass.speedTime -= increment;
                    }else{
                        thisClass.speedTime += 500;
                    }
                    thisClass.setRoundTimeout();
                })
            }
        }

        assignBoard(){
            this.player1.board = this.board1;
            this.player2.board = this.board2;
            this.storeOccupiedCells();
        }

        storeOccupiedCells(){
            [this.player1, this.player2].forEach((player)=>{
                player.ships.forEach((ship)=>{
                    let multiplyer = (ship.orientation === "horizontal")? 1:10;
                    let startIndex = parseInt(`${ship.startPosition.x}${ship.startPosition.y}`);
                    for(let i = 0; i < ship.size; i++){
                        ship.cellOccupied.push(player.board.cellArray[startIndex - multiplyer*i]);
                    }
                })
            })
        }

        renderElements(){
            let [gameElement, infoElement, battleFieldElement, posterElement]  =  extractNode([this, this.gameInfo, this.battleField, this.poster],['element','element','element','element'])
            let [players, boards] = extractNode([this.battleField, this.battleField], ['players','boards']);
            players.forEach((player,index)=>{
                $(battleFieldElement).append(player.element);
                $(player.element).append(player.header);
                $(player.element).append(boards[index].element)
                if($(player.element).data("playerNum") === 1){
                    $(battleFieldElement).append(
                        ` <div class="versus">
                            <h1>VS.</h1>
                          </div>
                        `
                    );
                }
            })
            $(gameElement).append(infoElement, battleFieldElement, posterElement);
            $("#root").append(gameElement);
        }
        
        renderShips(status){
            if(status){
                [this.player1, this.player2].forEach((player)=>{
                    player.ships.forEach((ship)=>{
                        ship.cellOccupied.forEach((cell)=>{  
                            $(cell.element).css("backgroundColor", ship.color).removeClass("hidden");
                        })
                    })
                })
            }else{
                let gridItems = $(this.battleField.element).find(".grid-item")
                $(gridItems).css("backgroundColor", "#ccc");
            }
        }

        start(){
            this.gameInfo.gameLog.updateRound(this.roundCounter);
            this.switchTurn();
        }
        
        switchTurn(){
            let returnObject = this.currentPlayer.shoot(this.opponentPlayer);
            this.isHit = returnObject.isHit;
            let x = returnObject.x;
            let y = returnObject.y;
            console.log(this.isHit);
            this.gameInfo.gameLog.updateStatus(this.currentPlayer.playerName, this.isHit, x, y);
            if(this.gameInfo.gameLog.isAllShipGone(this.opponentPlayer)){
                this.printWinner(this.currentPlayer);
                clearTimeout(this.roundTimeout);
                return;
            }
            this.setRoundTimeout();
        }

        setRoundTimeout(){
            clearTimeout(this.roundTimeout);
               this.roundTimeout = setTimeout(function(){
                    if(!this.isHit){
                        let temp = this.currentPlayer;
                        this.currentPlayer = this.opponentPlayer;
                        this.opponentPlayer = temp;
                        if(this.currentPlayer === this.player1){
                            this.roundCounter++;
                            this.gameInfo.gameLog.updateRound(this.roundCounter);
                        }
                    }
                    this.switchTurn(); 
                }.bind(this), this.speedTime);
        }

        printWinner(winner){
            let gameLogContentsElement = this.gameInfo.gameLog.element.find(".game-log-contents");
            let winnerStatusElement = $("<h1>").text(`WINNER: ${winner.playerName}`);
            gameLogContentsElement.append(winnerStatusElement);
        }
    }

    class GameInfo extends Parts{
        constructor(){
            super("div", ["game-info"], null);
            this.gameLog;
            this.scrollInterval;
            this.userScrolled = false;
            this.renderParts();
            this.addEventListenerGameLog();
        }

        renderParts(){
            let shipContainerElement = this.renderShowShipContainer();
            let gameSpeedContainerElement = this.renderGameSpeedContainer();
            this.gameLog = new GameLog();
            let gameLogContainerElement =  this.gameLog.element[0];
            $(this.element).append(shipContainerElement,gameSpeedContainerElement,gameLogContainerElement);
            
        }

        renderShowShipContainer(){
            let [showShipContainerElement, titleElement] = renderTitleAndContainer(["div","h2"], ["show-ship-container", "show-ship-title"], {"titleText":"Show Ships"})
            let toggleElement = $("<div>").addClass("toggle-show-ship");         
            let labelElement = $("<label>").addClass("switch");
            let inputAttributes = {
                "type": "checkbox",
                "id": "shipShow",
                "name": "show-ship-name"
            }

            let inputElement = $("<input>").attr(inputAttributes);
            let spanElement = $("<span>").addClass("slider round");

            $(labelElement).append(inputElement, spanElement);
            $(toggleElement).append(labelElement);
            $(showShipContainerElement).append(titleElement,toggleElement);
            return showShipContainerElement;
        }

        renderGameSpeedContainer(){
            let [gameSpeedContainerElement, titleElement] = renderTitleAndContainer(["div","h2"], ["change-game-speed-container", "game-speed-title"],{"titleText":"Modify Game Speed"});
            
            let buttonContainerElement = $("<div>").addClass("speed-button-container");
            let plusButtonElement = $("<button>").text("+").attr('id','btn-increase');
            let minusButtonElement = $("<button>").text("-").attr('id','btn-decrease');;
            let speedMeter = $("<p>");
            
            $(buttonContainerElement).append(minusButtonElement,plusButtonElement, speedMeter);
            $(gameSpeedContainerElement).append(titleElement, buttonContainerElement);
            return gameSpeedContainerElement;
        }

        renderGameLogContainer(){
            let [gameLogContainerElement, titleElement] = renderTitleAndContainer(["div","h2"],["game-log-container","game-log-title"], {"titleText":"Game Log"});
            
            let gameLogContentsElement = $("<div>").addClass("game-log-contents");
            
            gameLogContainerElement.append(titleElement,gameLogContentsElement);
            console.log(gameLogContainerElement)
            return gameLogContainerElement;
        }

        addEventListenerGameLog(){
            let gameLogContentsElement = this.gameLog.element.children(".game-log-contents")
            this.scrollInterval = setInterval(function(){
                this.scrollToBottom();
            }.bind(this) ,200);
            gameLogContentsElement.on("scroll",function(){
                let distanceFromBotton = gameLogContentsElement[0].scrollHeight - gameLogContentsElement.scrollTop() - gameLogContentsElement.innerHeight();
                console.log(this);
                if(distanceFromBotton > 50){
                    console.log(`Scrolled up!`, this.scrollInterval)
                    this.userScrolled = true;
                    clearInterval(this.scrollInterval);
                }else{
                    this.userScrolled = false;
                    clearInterval(this.scrollInterval);
                    this.scrollInterval = setInterval(function(){
                        this.scrollToBottom();
                    }.bind(this), 200)
                }
            }.bind(this))    
        }

        scrollToBottom(){
            let gameLogContentsElement = this.gameLog.element.children(".game-log-contents")
            gameLogContentsElement.scrollTop(gameLogContentsElement[0].scrollHeight);
        }
        
    }

    class GameLog extends Parts{
        constructor(){
            super("div", ["game-log-container"], null);
            this.element = this.renderParts();
            this.gameLogContentsElement = this.element.find(".game-log-contents");
        }
        renderParts(){
            let [gameLogContainerElement, titleElement] = renderTitleAndContainer(["div", "h2"], ["game-log-container", "game-log-title"], {"titleText":"Game Log"})
           
            let gameLogContentsElement = $("<div>").addClass("game-log-contents");
           
            gameLogContainerElement.append(titleElement, gameLogContentsElement);
            return gameLogContainerElement;
        }

        updateRound(roundCounter){
            $("<h1>").text(`Round ${roundCounter}`)
                .appendTo(this.gameLogContentsElement);
        }

        updateStatus(currentPlayer, isHit , x, y){
            let elementsArr = [];
            let playerNameElement = $("<h3>").text(`Shooter: ${currentPlayer}`);
            let isHitStatusElement = (isHit)? $("<p>").text(`HIT: POSITION (${x}, ${y})`).css("color","green") :  $("<p>").text(`MISSED: POSITION (${x}, ${y})`).css("color","red");
            elementsArr.push(playerNameElement,isHitStatusElement);
            this.gameLogContentsElement.append(...elementsArr);
        }

        isAllShipGone(opponentPlayer){
            let allShipGone = true;
            Object.keys(opponentPlayer.occupiedPositions).forEach((key)=>{
                if(Object.keys(opponentPlayer.occupiedPositions[key]).length !== 0){
                    allShipGone = false;
                    return allShipGone;
                }
            })
            return allShipGone
        }
    }

    class Poster extends Parts{
        constructor(){
            super("div", ["poster"]);
        }
    }
    
    class Ships{
        constructor(startPosition, endPosition, orientation, type, color){
            this.orientation = orientation;
            this.startPosition = startPosition;
            this.endPosition = endPosition;
            this.type = type;
            this.color = color;
            this.size = 0;
            this.cellOccupied = [];
            this.isDestroyed = false;
        }
        
    }
    
    class BattleShip extends Ships{
        constructor(startPosition, endPosition, orientation){
            super(startPosition, endPosition, orientation, "BattleShip", "Green");
            this.size = 4;
        }

    }

    class Cruiser extends Ships{
        constructor(startPosition, endPosition, orientation){
            super(startPosition, endPosition, orientation, "Cruiser", "Yellow");
            this.size = 3;
        }
    }

    class Destroyer extends Ships{
        constructor(startPosition, endPosition, orientation){
            super(startPosition, endPosition, orientation, "Destroyer", "Orange");
            this.size = 2;
        }
    }
    class Submarine extends Ships{
        constructor(startPosition, endPosition, orientation){
            super(startPosition, endPosition, orientation, "Submarine", "Red");
            this.size = 1;
        }
    }

    class BattleField extends Parts{
        constructor(player1Name, player2Name){
            super("div", ["battle-field"]);
            this.boards = [new Board(), new Board()];
            this.players = [new Player(player1Name), new Player(player2Name)];
        }
    }

    class Board extends Parts{
        constructor(){
            super("div",["grid"]);
            this.cellArray = Board.generateCell(true, this);  
        }
        static generateCell(isForBoard, instance){
            let cellArray = [];
            let idCounter = 0;
            for(let row = 0; row < 10; row++){
                for(let col = 0; col < 10; col++){
                    let newCell = new Cell(idCounter, row, col);
                    if(isForBoard){
                        $(instance.element).append($(newCell.element));
                    }
                    cellArray.push(newCell);
                    idCounter++;
                }  
            }
            return cellArray;
        }
       
    }
  
    class Player extends Parts{
        static playerCount = 1;
        constructor(name){
            if(Player.playerCount === 3){
                Player.playerCount = 1;
            }
            super("div",[`player-field`]);
            this.playerName = name;
            $(this.element).data("playerNum", Player.playerCount);
            this.occupiedPositions = {};
            this.header = this.renderHeader();
            this.board = null;
            this.ships = this.generateShips();
            this.mode = "hunting";
            this.remainingTargetCells = Board.generateCell();
            this.potentialCells = [];
            Player.playerCount++;
        }

        renderHeader(){
            let header = $("<div>").addClass(`player-header player-${Player.playerCount}`);
            console.log(header);
            let headerText = $("<h1>").text(this.playerName);
            header.append(headerText);
            return header[0];
        }

        generateShips(){
            let battleShips = [new BattleShip()];
            let cruiserShips = [new Cruiser(), new Cruiser()];
            let destroyerShips = [new Destroyer(), new Destroyer(), new Destroyer()];
            let sumbarineShips = [new Submarine(), new Submarine(), new Submarine(), new Submarine()];
            let ships = [...battleShips, ...cruiserShips, ...destroyerShips, ...sumbarineShips];
            ships.forEach(function(ship){
                this.setUniquePosition(ship);
            }.bind(this)) 
            console.log(ships);
            return ships
        }

        setUniquePosition(newShip){
            let found = false;
            while(!found){
                let x = getRandomInt(0, 9);
                let y = getRandomInt(0, 9);
                let orientation = (getRandomInt(0,1)===0)? "horizontal": "vertical";
                if((orientation === "horizontal" && ((y - newShip.size + 1) >= 0)) || (orientation === "vertical" && ((x - newShip.size + 1) >= 0))){
                    if(!this.isPositionOccupied(x, y, orientation, newShip.size) && this.isOneSpaceAway(x, y, orientation, newShip.size)){
                        for(let i = 0; i < newShip.size; i++){
                            if(orientation === "vertical"){
                                if(this.occupiedPositions[x-i] === undefined){
                                    this.occupiedPositions[x-i] = {};
                                }
                                this.occupiedPositions[x-i][y] = true;
                            }else if(orientation === "horizontal"){
                                if(this.occupiedPositions[x] === undefined){
                                    this.occupiedPositions[x] = {};
                                }
                                this.occupiedPositions[x][y-i] = true;
                            }
                        }
                        let coordinates = {x,y}
                        newShip.startPosition = coordinates
                        newShip.orientation = orientation;
                        found = true;
                    }
                }
            }
          
        }

        isPositionOccupied(x, y, orientation, shipSize){
            for(let i = 0; i < shipSize; i++){
                if( orientation === "horizontal" && 
                    this.occupiedPositions[x] !== undefined && 
                    this.occupiedPositions[x][y-i] === true){
                    return true;
                }
                if( orientation === "vertical" && 
                    this.occupiedPositions[x-i] !== undefined && 
                    this.occupiedPositions[x-i][y] === true){
                    return true;
                }
            }
            return false
        }

        isOneSpaceAway(x, y, orientation, shipSize){
            let n = (orientation === "horizontal")? x:y;
            let m = (orientation === "horizontal")? y:x;
            for(let i = Math.max(0, n - 1); i <= Math.min(9, n + 1); i++){
                for(let k = Math.max(0, m - shipSize ); k <= Math.min(9,m+1); k++){
                    if((i === n) && (k >= m-shipSize+1 && k <= m)) continue;
                    let row = (orientation === "horizontal")? i:k
                    let col = (orientation === "horizontal")? k:i
                    
                    if(this.isPositionOccupied(row, col, orientation, 1)){
                        return false;
                    }
                }
            }
            return true;
        }
        shoot(opponentPlayer){
            let isHit = false;
            let returnObject = {};
            let remainingCellIndex;
            let targetCell;
            let indexTarget;
            if(this.mode === "hunting"){ 
                remainingCellIndex = Math.floor(Math.random() * this.remainingTargetCells.length);
                let x = this.remainingTargetCells[remainingCellIndex].x;
                let y = this.remainingTargetCells[remainingCellIndex].y;

                indexTarget = parseInt(`${x}${y}`);
                targetCell = opponentPlayer.board.cellArray[indexTarget];
                console.log(targetCell);
                if(this.isHit(targetCell, opponentPlayer.occupiedPositions)){
                    
                    this.updateCell(targetCell, remainingCellIndex);
                    this.storePotentialCells(x,y,indexTarget,opponentPlayer);

                    if(this.potentialCells.length !== 0){
                        this.mode = "targeting";
                    }

                    isHit = true;
                }
                returnObject.x = x;
                returnObject.y = y;
               
            }else if(this.mode === "targeting"){
                if(this.potentialCells.length !== 0){
                    targetCell = this.potentialCells.shift();
                    console.log(targetCell);
                    remainingCellIndex = this.remainingTargetCells.findIndex(
                        function(cell){
                            let targetCellId = $(targetCell.element).attr("id");
                            let cellId = $(cell.element).attr("id");
                            let isEqual = (targetCellId === cellId)? true:false
                            return isEqual;
                        }
                    )
                    console.log("found!", this.remainingTargetCells[remainingCellIndex]);
                    indexTarget = parseInt(`${targetCell.x}${targetCell.y}`);
                    if(this.isHit(targetCell, opponentPlayer.occupiedPositions)){
                        this.updateCell(targetCell, remainingCellIndex);
                        this.storePotentialCells(targetCell.x, targetCell.y, indexTarget, opponentPlayer);
                        isHit = true;
                    }
                    if(this.potentialCells.length === 0){
                        this.mode = "hunting";
                        console.log("SWITCHED BACK TO HUNTING!")
                    }
                    returnObject.x = targetCell.x;
                    returnObject.y = targetCell.y;
                }
            }

            if(!isHit){
                this.updateCell(targetCell, remainingCellIndex);
            }
            returnObject.isHit = isHit;
            return returnObject;
        }

        updateCell(targetCell, remainingCellIndex){
            console.log(targetCell);
            console.log(remainingCellIndex);
            if((!targetCell.isDestroyed || remainingCellIndex === undefined)){
                console.log("deleted")
                let deletedElement = this.remainingTargetCells.splice(remainingCellIndex,1)
                console.log(deletedElement[0].element);
                targetCell.isDestroyed = true;
                targetCell.destroyCell();
            }            
        }

        storePotentialCells(x,y,indexTarget,opponentPlayer){
            let cornerNums = [];
            if(x === 0){
                cornerNums.push(10)
            }else if(x === 9){
                cornerNums.push(-10);
            }else{
                cornerNums.push(-10,10)
            }
            if(y === 0){
                cornerNums.push(1)
            }else if(y === 9){
                cornerNums.push(-1);
            }else{
                cornerNums.push(1,-1);
            }
            cornerNums.forEach(function(num){
                let isShot = opponentPlayer.board.cellArray[indexTarget + num].isDestroyed;
                console.log("ISSHOT??",isShot)
                let indexPotentialTarget = indexTarget + num;
                if(((indexPotentialTarget >= 0) && (indexPotentialTarget <= 99)) && !isShot){
                    console.log("added to potential cells")
                    this.potentialCells.push(opponentPlayer.board.cellArray[indexPotentialTarget])
                }
            }.bind(this));
        }

        isHit(targetCell, opponentOccupiedPositions){
            let x = targetCell.x;
            let y = targetCell.y; 
            if(opponentOccupiedPositions[x] === undefined){
                console.log("MISSED X")
                return false;
            }else if(opponentOccupiedPositions[x][y] === undefined){
                console.log("MISSED X n Y")
                return false;
            }else{
                delete opponentOccupiedPositions[x][y];
                console.log("HIT")
                return true
            }
        }
    }

   class Cell extends Parts{
        constructor(id,x,y){
            super("div", ["grid-item","hidden"]);
            this.element.id = id;
            this.x = x;
            this.y = y;
            this.isDestroyed = false;
            this.textElement = $("<p>").text(`${x}, ${y}`)
            $(this.element).append(this.textElement)
        }
        destroyCell(){
            $(this.element).addClass("isShot");
        }
   }

    function renderTitleAndContainer(elements, classes, properties){
        let elementContainer = $(`<${elements[0]}>`).addClass(classes[0]);
        let titleElement = $(`<${elements[1]}>`).addClass(classes[1]);
        $(titleElement).text(properties.titleText);
        return [elementContainer, titleElement];
    }

    function extractNode(nodes, properties){
        return nodes.map((node,index)=>node[properties[index]])
    }
    
    function getRandomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }
    
    let _game1 = new BattleShipGame("Player 1","Player 2", 1000);
    let _game2 = new BattleShipGame("CPU 1","CPU 2", 1000);
  });
