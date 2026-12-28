/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec4, fract, dot, struct, vec3, ivec2, vec2, floor, mod, If, float, length, add, mul, smoothstep, sub, mix, max, select, bool, abs, pow, min, step, normalize, mat2, cos, sin, clamp, cross, dFdx, dFdy } from 'three/tsl';
import { uO, uK_l, uN_l, uBi_l, uRa_l, hL, uMz, uLn_l, uPix, uSg, uZs, uFr, uKs, uOr_l, uSn, uSw, uD_s, uMk, uZi } from '../dane.js';
import { inn, iu, nrmOf, VO, SZ, hgt, skR } from './teren.js';
import { vn } from './szum.js';
import { pgM, usQ, usI, usT, usH, usB } from './rzezba.js';
import { spM, rzQ } from './rozpad.js';
import { rvB, rvH } from './rzeki.js';
import { zbR, zbZ, zbG } from './masy.js';
import { osM } from './osobliwosci.js';
import { zaH } from './zaspy.js';
import { gd } from './kafelki.js';
import { tZ } from './slady.js';
import { sunT, irr, PI } from './atmosfera.js';
import { sunSh } from './swiatlo.js';


export const h4 = /*@__PURE__*/ Fn( ( [ c ] ) => {

	const p = vec4( fract( vec4( c.xyxy ).mul( vec4( .1031, .1030, .0973, .1099 ) ) ) ).toVar();
	p.addAssign( dot( p, p.wzxy.add( 33.33 ) ) );

	return fract( p.xxyz.add( p.yzzw ).mul( p.zywx ) );

}, { c: 'vec2', return: 'vec4' } );

export const Rv = struct( {
	P: 'vec3',
	N: 'vec3',
	C: 'vec3',
	rel: 'vec3',
	S: 'float',
	W: 'float'
}, 'Rv' );

export const glazV = /*@__PURE__*/ Fn( ( [ aV, iid, uCe, uNn, uSh ] ) => {

	const r_ = Rv().toVar();
	r_.get( 'P' ).assign( vec3( 0. ) );
	r_.get( 'N' ).assign( vec3( 0., 0., 1. ) );
	r_.get( 'C' ).assign( vec3( 0. ) );
	r_.get( 'S' ).assign( 0. );
	r_.get( 'W' ).assign( 0. );
	r_.get( 'rel' ).assign( vec3( 0., 0., - 1e7 ) );
	const g = ivec2( ivec2( iid.mod( uNn ), iid.div( uNn ) ).sub( uNn.div( 2 ) ) ).toVar();
	const c = vec2( floor( uO.xy.div( uCe ) ).add( vec2( g ) ) ).toVar();
	const h = vec4( h4( mod( c, 4096. ).add( uCe ) ) ).toVar(), k = vec4( h4( mod( c, 4096. ).mul( 1.37 ).add( uCe ).add( 7. ) ) ).toVar();
	const p = vec2( c.add( .5 ).add( h.xy.sub( .5 ).mul( .9 ) ).mul( uCe ) ).toVar();

	If( inn( p ).lessThan( .6 ), () => {

		return r_;

	} );

	const u = vec2( iu( p ) ).toVar();
	const K = vec4( uK_l( u, 0. ) ).toVar();

	If( K.b.greaterThan( .02 ), () => {

		return r_;

	} );

	const n = vec3( nrmOf( uN_l( u, 0. ) ) ).toVar();
	const sl = float( length( n.xy ).div( n.z ) ).toVar();
	const q = float( length( p.sub( VO ) ).mul( 1e-3 ) ).toVar();
	const den = float( add( .10, mul( .30, smoothstep( .45, .7, vn( p.div( 190. ) ) ) ) ).add( mul( .55, smoothstep( .16, .45, sl ) ).mul( sub( 1., smoothstep( .95, 1.25, sl ) ) ) ) ).toVar();
	const sz = float( 1. ).toVar();
	den.mulAssign( mix( 1., 1.25, smoothstep( 9., 4., q ) ) );

	If( p.y.greaterThan( 24600. ), () => {

		const b = vec2( p.sub( vec2( 0., 49152. ) ).div( SZ ).add( .5 ) ).toVar();
		const A = vec4( uBi_l( b, 0., 0. ) ).toVar(), B = vec4( uBi_l( b, 1., 0. ) ).toVar();

		If( A.b.greaterThan( .05 ), () => {

			return r_;

		} );

		If( A.r.greaterThan( .2 ), () => {

			den.assign( mul( .75, smoothstep( .45, .75, A.g ) ) );

		} ).Else( () => {

			den.assign( mix( den, .85, A.g ) );

		} );

		den.assign( mix( den, add( .07, mul( .62, smoothstep( .14, .42, sl ) ).mul( sub( 1., smoothstep( .95, 1.25, sl ) ) ) ), smoothstep( .3, .7, B.a ) ) );
		den.mulAssign( sub( 1., mul( .93, max( A.a, B.g ) ) ) );
		den.assign( mix( den, .55, B.r.mul( smoothstep( .12, .4, sl ) ) ) );
		den.mulAssign( mix( 1., .55, B.r.mul( sub( 1., smoothstep( .12, .3, sl ) ) ) ) );

		If( B.b.lessThan( .52 ).and( B.b.greaterThan( .04 ) ), () => {

			den.assign( mix( den, .8, B.b.mul( 2. ) ) );
			sz.assign( add( 1., mul( .9, B.b ).mul( 2. ) ) );

		} ).ElseIf( B.b.greaterThanEqual( .52 ), () => {

			den.assign( .22 );

		} );

	} );

	den.mulAssign( sub( 1., mul( .8, pgM( p ) ) ) );

	If( spM( p ).greaterThan( .02 ), () => {

		return r_;

	} );

	const rq = vec4( rzQ( p ) ).toVar();

	If( rq.x.lessThan( 1.5 ), () => {

		return r_;

	} );

	const rb = vec4( rvB( p ) ).toVar();

	If( rb.x.lessThan( .8 ), () => {

		If( rb.z.lessThan( .35 ).and( rb.z.greaterThan( - .5 ) ).or( rb.y.lessThan( 1.3 ) ), () => {

			return r_;

		} );

		den.assign( select( rb.z.lessThan( 0. ), .20, mul( .62, rb.z ) ) );

	} ).ElseIf( rb.x.lessThan( add( 2., mul( 1.5, rb.y ) ) ), () => {

		den.assign( max( den, add( .35, mul( .4, rb.z ) ) ) );

	} );

	const uq = vec4( usQ( p ) ).toVar();
	const ui = bool( usI( uq ) ).toVar();

	If( ui.and( uq.y.greaterThan( 2. ) ), () => {

		const ut = vec3( usT( uq ) ).toVar();
		const x = float( uq.x.negate().sub( ut.y ).div( ut.z ) ).toVar();

		If( uq.x.lessThan( 1.5 ).and( x.lessThan( .12 ) ), () => {

			return r_;

		} );

		If( abs( uq.z.sub( 41. ) ).lessThan( .5 ).and( uq.x.lessThan( 14. ) ), () => {

			return r_;

		} );

		const to = float( smoothstep( .35, .95, x ).mul( smoothstep( 1.9, 1.1, x ) ) ).toVar();
		den.assign( mix( den, .88, to ) );
		sz.mulAssign( add( 1., mul( .7, to ) ) );

	} );

	If( true, () => {

		const z0 = vec4( zbR( p ) ).toVar();

		If( z0.x.greaterThan( 1.5 ).and( z0.x.lessThan( 2.5 ) ), () => {

			const hh = float( uRa_l( vec3( z0.yz, 2. ), 0. ).y ).toVar();
			const q_ = float( smoothstep( .5, 2.5, hh ) ).toVar();
			den.assign( mix( den, .90, q_ ) );
			sz.mulAssign( add( 1., mul( .75, q_ ) ) );

		} );

	} );

	If( h.z.greaterThan( den ), () => {

		return r_;

	} );

	If( osM( p ).greaterThan( .02 ), () => {

		return r_;

	} );

	const wl = float( hL( u ) ).toVar();
	const z = float( hgt( p, 0. ).add( skR( p, - 3. ) ).add( rq.z ) ).toVar();

	If( ui, () => {

		z.assign( usH( p, uq, usB( p, uq ) ) );

	} );

	If( rb.x.lessThan( 60. ), () => {

		z.assign( rvH( p, z ) );

	} );

	const zo = vec4( zbR( p ) ).toVar();

	If( zo.x.greaterThanEqual( 0. ), () => {

		const zf = vec4( uRa_l( vec3( zo.yz, zo.x ), 0. ) ).toVar();

		If( zo.x.lessThan( 1.5 ).and( zf.y.greaterThan( .6 ) ), () => {

			return r_;

		} );

		If( zf.y.lessThan( .3 ).and( zf.x.lessThan( - 1. ) ), () => {

			return r_;

		} );

		z.addAssign( zbZ( zo.x, zf.x, zf.y ).add( zbG( p, zo.x, zf.y ) ) );

	} );

	If( p.y.lessThan( - 9800. ).and( z.lessThan( uMz.y.add( 1.6 ) ) ).and( ui.and( uq.z.greaterThan( 40.5 ) ).and( uq.z.lessThan( 41.5 ) ).not() ).and( p.x.greaterThan( - 6000. ) ), () => {

		return r_;

	} );

	If( wl.greaterThan( 401. ).and( z.lessThan( wl.add( .15 ) ) ), () => {

		return r_;

	} );

	If( q.lessThan( 7.6 ).and( uLn_l( p.sub( vec2( 8400., 6400. ) ).div( 12288. ).add( .5 ), 1. ).r.greaterThan( .004 ) ), () => {

		return r_;

	} );

	const s = float( uCe.mul( add( .045, mul( .24, pow( h.w, 4.5 ) ) ) ).mul( sz ) ).toVar();
	const d = float( length( vec3( p, z ).sub( uO ) ) ).toVar();
	const ed = float( smoothstep( .5, .40, max( abs( p.x.sub( uO.x ) ), abs( p.y.sub( uO.y ) ) ).div( uCe.mul( float( uNn ) ) ) ) ).toVar();
	s.mulAssign( ed );

	If( s.lessThan( d.mul( uPix ).mul( 1.5 ) ), () => {

		return r_;

	} );

	If( uSh.greaterThan( 1.5 ), () => {

		const zs0 = float( uSg.mul( add( 1., mul( .6, smoothstep( 900., 2400., z ) ) ) ) ).toVar();
		const hr = float( s.mul( add( .30, mul( .34, k.w ) ) ).sub( zs0 ) ).toVar();

		If( hr.lessThan( .10 ).or( sl.greaterThan( .65 ) ), () => {

			return r_;

		} );

		const Hh = float( min( hr.mul( .66 ), 1.3 ).mul( smoothstep( 0., .75, uZs.x ) ).sub( uZs.y ) ).toVar();

		If( Hh.lessThan( .03 ), () => {

			return r_;

		} );

		const Ld = float( s.mul( add( 1.8, mul( 5.2, uZs.x ) ) ) ).toVar(), u = float( aV.x ).toVar(), w = float( aV.y ).toVar();
		const W = vec2( uFr.xy ).toVar(), Wp = vec2( uFr.y.negate(), uFr.x ).toVar();
		const ww = float( s.mul( sub( .98, mul( .62, u ).mul( u ) ) ) ).toVar();
		const q = vec2( p.add( W.mul( u.mul( Ld ).sub( s.mul( .25 ) ) ) ).add( Wp.mul( w ).mul( ww ) ) ).toVar();
		const cw = float( sub( 1., w.mul( w ) ).mul( sub( 1., w.mul( w ) ) ) ).toVar();
		const pu = float( sub( 1., smoothstep( .0, 1., u ) ).mul( smoothstep( - .10, .14, u ) ) ).toVar(), pd_ = float( sub( 1., smoothstep( .0, 1., u.add( .03 ) ) ).mul( smoothstep( - .10, .14, u.add( .03 ) ) ) ).toVar();
		r_.get( 'P' ).assign( vec3( q, hgt( q, 0. ).add( skR( q, - 3. ) ).add( zaH( q ) ).add( Hh.mul( pu ).mul( cw ) ).sub( mul( .05, step( .99, max( abs( w ), u ) ) ) ) ) );
		const gd = vec2( W.mul( pd_.sub( pu ).div( .03 ).mul( Hh ).mul( cw ).div( Ld ) ).add( Wp.mul( float( - 4. ).mul( w ).mul( sub( 1., w.mul( w ) ) ).mul( Hh ).mul( pu ).div( ww ) ) ) ).toVar();
		r_.get( 'N' ).assign( normalize( n.add( vec3( gd.negate(), 0. ) ) ) );
		r_.get( 'C' ).assign( vec3( .86, .885, .93 ) );
		r_.get( 'S' ).assign( s );
		r_.get( 'W' ).assign( 1. );
		const e = vec2( r_.get( 'P' ).xy.sub( uO.xy ) ).toVar();
		r_.get( 'rel' ).assign( vec3( e, r_.get( 'P' ).z.sub( dot( e, e ).div( 12742000. ) ).sub( uO.z ) ) );

		return r_;

	} );

	const a = float( k.x.mul( 6.283 ) ).toVar(), t = float( k.y.mul( 1.2 ).sub( .6 ) ).toVar();
	const v = vec3( aV ).toVar();
	const bump = float( add( .72, mul( .55, vn( v.xy.mul( 1.7 ).add( k.zw.mul( 50. ) ) ) ) ).add( mul( .30, vn( v.yz.mul( 3.1 ).add( k.xy.mul( 70. ) ) ) ) ) ).toVar();
	v.mulAssign( bump );
	v.mulAssign( vec3( 1., add( .62, mul( .38, k.z ) ), add( .50, mul( .35, k.w ) ) ) );
	v.yz.assign( mat2( cos( t ), sin( t ), sin( t ).negate(), cos( t ) ).mul( v.yz ) );
	v.xy.assign( mat2( cos( a ), sin( a ), sin( a ).negate(), cos( a ) ).mul( v.xy ) );
	const zs_ = float( uSg.mul( add( 1., mul( .6, smoothstep( 900., 2400., z ) ) ) ) ).toVar();
	const P = vec3( vec3( p, z.sub( s.mul( .18 ) ).sub( zs_ ) ).add( v.mul( s ) ) ).toVar();

	If( uSh.greaterThan( .5 ), () => {

		const ls = float( dot( uKs, n ) ).toVar();

		If( ls.lessThan( .03 ), () => {

			return r_;

		} );

		const t_ = float( dot( P.sub( vec3( p, z ) ), n ).div( ls ) ).toVar();
		t_.assign( clamp( t_, 0., s.mul( 7. ) ) );
		P.subAssign( uKs.mul( t_ ) );
		P.addAssign( n.mul( add( .03, d.mul( .0006 ) ) ) );

	} );

	r_.get( 'N' ).assign( normalize( aV ) );
	r_.get( 'P' ).assign( P );
	r_.get( 'S' ).assign( s );
	const ao4 = vec4( uOr_l( u, 0. ) ).toVar();
	const al = vec3( ao4.rgb.mul( ao4.rgb ) ).toVar();
	r_.get( 'W' ).assign( max( smoothstep( - 60., 170., ao4.a.mul( 5100. ).sub( 2600. ).sub( uSn ) ), smoothstep( .28, .62, uSw.mul( add( 1., mul( .3, smoothstep( 900., 2400., z ) ) ) ) ) ) );
	r_.get( 'C' ).assign( mix( al, vec3( dot( al, vec3( .33 ) ) ).mul( vec3( 1.05, 1., .95 ) ).add( .02 ), mul( .45, sub( 1., mul( .8, smoothstep( .3, .7, uBi_l( p.sub( vec2( 0., 49152. ) ).div( SZ ).add( .5 ), 1., 0. ).a ) ).mul( step( 24600., p.y ) ) ) ) ).mul( add( .72, mul( .6, k.x ) ) ) );

	If( p.y.greaterThan( 24600. ).and( uBi_l( p.sub( vec2( 0., 49152. ) ).div( SZ ).add( .5 ), 0., 0. ).r.greaterThan( .2 ) ), () => {

		r_.get( 'C' ).assign( vec3( .19, .175, .16 ).mul( add( .8, mul( .6, k.x ) ) ) );

	} );

	const e = vec2( P.xy.sub( uO.xy ) ).toVar();
	r_.get( 'rel' ).assign( vec3( e, P.z.sub( dot( e, e ).div( 12742000. ) ).sub( uO.z ) ) );

	return r_;

}, { aV: 'vec3', iid: 'int', uCe: 'float', uNn: 'int', uSh: 'float', return: 'Rv' } );

export const glazF = /*@__PURE__*/ Fn( ( [ vP, vN, vC, vS, vW ] ) => {

	const n = vec3( normalize( cross( dFdx( vP ), dFdy( vP ) ) ) ).toVar();
	const v = vec3( normalize( uO.sub( vP ) ) ).toVar();

	If( dot( n, v ).lessThan( 0. ), () => {

		n.assign( n.negate() );

	} );

	const w = vec3( pow( abs( n ), vec3( 3. ) ) ).toVar();
	w.divAssign( w.x.add( w.y ).add( w.z ) );
	const q = vec3( vP.div( max( vS.mul( 1.6 ), 1.2 ) ) ).toVar();
	const t = vec4( uD_s( q.yz, 0. ).mul( w.x ).add( uD_s( q.xz, 0. ).mul( w.y ) ).add( uD_s( q.xy, 0. ).mul( w.z ) ) ).toVar();
	const g = vec2( t.rg.mul( 2. ).sub( 1. ) ).toVar();
	n.assign( normalize( n.add( vec3( g.x.mul( w.y ).add( g.y.mul( w.z ) ), g.x.mul( w.x ).add( g.x.mul( w.z ) ), g.y.mul( w.x.add( w.y ) ) ).mul( .8 ) ) ) );
	const a = vec3( vC.mul( add( .45, mul( 1.1, t.b ) ) ).mul( mix( 1., .58, uMk ) ) ).toVar();

	If( true, () => {

		const zt_ = float( smoothstep( .8, - 1.8, tZ( vP.z ) ) ).toVar();
		a.assign( mix( a, a.mul( .75 ).add( vec3( .05, .07, .085 ) ), uZi.z.mul( zt_ ).mul( .6 ) ) );
		a.assign( mix( a, vec3( .70, .755, .81 ), uZi.y.mul( zt_ ).mul( smoothstep( - .1, .7, n.z ) ).mul( add( .35, mul( .6, t.b ) ) ) ) );

	} );

	a.assign( mix( a, vec3( .86, .885, .93 ), vW.mul( smoothstep( sub( .30, mul( .28, smoothstep( .05, .5, uSg ) ) ), sub( .62, mul( .30, smoothstep( .05, .5, uSg ) ) ), n.z.add( mul( .30, t.b.sub( .5 ) ) ) ) ) ) );
	const ao = float( clamp( add( .45, mul( .55, vN.z.mul( .5 ).add( .5 ) ).mul( 1.5 ) ), 0., 1. ) ).toVar();
	const E = vec3( sunT( vP.z ).mul( max( dot( n, uKs ), 0. ) ).mul( sunSh( vP.add( vec3( 0., 0., 2.5 ) ) ) ) ).toVar();
	const Ek = vec3( irr( vP.z ).mul( add( .55, mul( .45, n.z ) ) ).mul( ao ).add( vec3( .017, .024, .036 ).mul( add( .5, mul( .5, n.z ) ) ) ).add( sunT( vP.z ).mul( max( uKs.z, 0. ) ).mul( .5 ).mul( .24 ).mul( sub( 1., n.z.mul( .5 ) ) ).mul( vec3( 1.1, 1., .85 ) ) ) ).toVar();

	return vec4( a.div( PI ).mul( E.add( Ek ) ), 1. );

}, { vP: 'vec3', vN: 'vec3', vC: 'vec3', vS: 'float', vW: 'float', return: 'vec4' } );

export const cienF = /*@__PURE__*/ Fn( ( [ vP ] ) => {

	const k = float( sunSh( vP.add( vec3( 0., 0., 3. ) ) ).mul( smoothstep( .01, .12, uKs.z ) ) ).toVar();

	return vec4( mix( vec3( 1. ), vec3( .30, .36, .46 ), k ), 1. );

}, { vP: 'vec3', return: 'vec4' } );

export const zasF = /*@__PURE__*/ Fn( ( [ vP, vN ] ) => {

	const v = vec3( normalize( uO.sub( vP ) ) ).toVar(), n = vec3( normalize( vN ) ).toVar();
	const t = vec4( uD_s( vP.xy.div( 2.3 ), 3. ) ).toVar(), t2 = vec4( uD_s( vP.xy.div( 9. ), 0. ) ).toVar();
	n.assign( normalize( n.add( vec3( t.rg.mul( 2. ).sub( 1. ).mul( .05 ).add( t2.rg.mul( 2. ).sub( 1. ).mul( .05 ) ), 0. ) ) ) );
	const nl = float( max( dot( n, uKs ), 0. ) ).toVar(), sh = float( sunSh( vP.add( vec3( 0., 0., 2.5 ) ) ) ).toVar();
	const a = vec3( vec3( .86, .885, .93 ).mul( add( .96, mul( .08, t.b ) ) ) ).toVar();
	const E = vec3( sunT( vP.z ).mul( nl ).mul( sh ) ).toVar();
	const Ek = vec3( irr( vP.z ).mul( add( .62, mul( .38, n.z ) ) ).add( vec3( .017, .024, .036 ).mul( add( .5, mul( .5, n.z ) ) ) ) ).toVar();
	const h = vec3( normalize( v.add( uKs ) ) ).toVar();

	return vec4( a.div( PI ).mul( E.add( Ek ) ).add( E.mul( pow( max( dot( n, h ), 0. ), 24. ) ).mul( .02 ) ), 1. );

}, { vP: 'vec3', vN: 'vec3', return: 'vec4' } );
